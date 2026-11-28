#!/usr/bin/env python3
"""Local KHAB Garage server. Standard library only."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from http.cookies import SimpleCookie
import json, re, hashlib, secrets, time, threading
from datetime import datetime
try:
    from zoneinfo import ZoneInfo
    LOCAL_TZ = ZoneInfo("Asia/Tehran")
except Exception:
    LOCAL_TZ = None

ROOT = Path(__file__).resolve().parent
USERS_FILE = ROOT / "users.json"
REQUESTS_FILE = ROOT / "subscription_requests.json"
CHAT_USAGE_FILE = ROOT / "chat_usage.json"
CHAT_HISTORY_FILE = ROOT / "chat_history.json"
PLAN_CONFIG = {"free": {"label":"رایگان", "daily_chats":10, "faq_limit":500}, "proplus": {"label":"پایه", "daily_chats":100, "faq_limit":1000}, "premium": {"label":"پیشنهادی ویژه", "daily_chats":500, "faq_limit":2000}, "propremium": {"label":"حرفه‌ای / پرو پریمیوم", "daily_chats":None, "faq_limit":4000}}
# قیمت‌ها به تومان؛ مبلغ سمت سرور محاسبه می‌شود و از مرورگر پذیرفته نمی‌شود.
PLAN_PRICES = {"proplus": {1:100000, 2:200000, 3:300000, 6:400000, 12:600000}, "premium": {1:200000, 2:400000, 3:600000, 6:800000, 12:1100000}, "propremium": {1:400000, 2:500000, 3:700000, 6:900000, 12:1800000}}
# Admin passcodes are checked only on the server, never sent to browser JavaScript.
ADMIN_HASHES_FILE = ROOT / "admin-secrets.json"
SESSIONS = {}
LOCK = threading.RLock()

def read_json(path, default):
    try: return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError): return default

def write_json(path, data):
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(path)

def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 180_000).hex()
    return salt, digest

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if self.path.startswith("/api/"):
            return self.api_get()
        clean_path = self.path.split("?",1)[0]
        if clean_path == "/data/automotive_faq.json":
            user, _ = self.session()
            cfg = self.plan_config(user) if user and user.get("role") == "user" else dict(PLAN_CONFIG["free"], plan="free")
            bank = read_json(ROOT / "data" / "automotive_faq.json", {"items":[],"count":0})
            bank["items"] = bank.get("items",[])[:cfg["faq_limit"]]
            bank["count"] = len(bank["items"])
            return self.respond(bank)
        if clean_path in ("/features.html", "/pro-lab.html"):
            user, _ = self.session()
            if not user or user.get("role") != "user" or self.approved_plan(user) != "propremium":
                self.send_response(302); self.send_header("Location", "/portal.html"); self.end_headers(); return
        if clean_path in ("/users.json","/subscription_requests.json","/admin-secrets.json","/chat_usage.json","/chat_history.json","/server.py"):
            self.send_error(404); return
        if self.path == "/": self.path = "/portal.html"
        return super().do_GET()

    def do_POST(self):
        if not self.path.startswith("/api/"):
            self.send_error(404); return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length > 1000000: raise ValueError("درخواست بیش از اندازه بزرگ است.")
            data = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
            self.api_post(data)
        except (ValueError, json.JSONDecodeError) as exc:
            self.respond({"error": str(exc)}, 400)
        except Exception:
            self.respond({"error": "خطای داخلی سرور رخ داد."}, 500)

    def session(self):
        cookie = SimpleCookie()
        try: cookie.load(self.headers.get("Cookie", ""))
        except Exception: pass
        morsel = cookie.get("khab_session")
        sid = morsel.value if morsel else ""
        return SESSIONS.get(sid), sid

    def require(self, role=None):
        user, _ = self.session()
        if not user: raise PermissionError("ابتدا وارد حساب شوید.")
        if role and user.get("role") != role: raise PermissionError("دسترسی مجاز نیست.")
        return user

    def approved_plan(self, user):
        if not user or user.get("role") != "user": return None
        rows = read_json(REQUESTS_FILE, [])
        rank = {"proplus": 1, "premium": 2, "propremium": 3}
        now = int(time.time())
        approved = [r.get("plan") for r in rows if r.get("user_id") == user.get("id") and r.get("status") == "approved" and (not r.get("expires_at") or int(r.get("expires_at", 0)) > now)]
        return max(approved, key=lambda p: rank.get(p, 0)) if approved else None

    def plan_config(self, user):
        plan = self.approved_plan(user)
        key = plan or "free"
        cfg = dict(PLAN_CONFIG[key]); cfg["plan"] = key
        return cfg

    def api_get(self):
        try:
            if self.path == "/api/me":
                user, _ = self.session()
                if not user: return self.respond({"error":"وارد نشده‌اید."},401)
                cfg = self.plan_config(user) if user.get("role") == "user" else {"plan":"admin","label":"مدیر","daily_chats":None,"faq_limit":4000}
                return self.respond({"role":user["role"],"name":user.get("name","مدیر"),"username":user.get("username",""),"approved_plan":None if cfg["plan"]=="free" else cfg["plan"],"plan":cfg})
            if self.path == "/api/requests":
                user=self.require("user")
                rows=[r for r in read_json(REQUESTS_FILE,[]) if r["user_id"]==user["id"]]
                return self.respond({"requests":rows})
            if self.path == "/api/chat-history":
                user=self.require("user")
                rows=read_json(CHAT_HISTORY_FILE,{})
                return self.respond({"conversations":rows.get(str(user["id"]),[])})
            if self.path == "/api/admin-requests":
                self.require("admin")
                return self.respond({"requests":read_json(REQUESTS_FILE,[])})
            self.send_error(404)
        except PermissionError as e: self.respond({"error":str(e)},403)

    def api_post(self, data):
        path=self.path
        if path == "/api/register":
            name=str(data.get("name","")).strip()
            username=str(data.get("username","")).strip()
            email=str(data.get("email","")).strip().lower()
            password=str(data.get("password",""))
            if len(name)<2 or not re.fullmatch(r"[A-Za-z0-9_.-]{3,24}",username): raise ValueError("نام یا نام کاربری معتبر نیست. نام کاربری ۳ تا ۲۴ حرف انگلیسی باشد.")
            if len(password)<6: raise ValueError("رمز عبور باید حداقل ۶ کاراکتر باشد.")
            if email and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+",email): raise ValueError("ایمیل معتبر وارد کنید.")
            with LOCK:
                users=read_json(USERS_FILE,[])
                if any(u.get("username","").lower()==username.lower() or (email and u.get("email","").lower()==email) for u in users): raise ValueError("این نام کاربری یا ایمیل قبلاً ثبت شده است.")
                salt,digest=hash_password(password)
                user={"id":secrets.token_hex(12),"name":name,"username":username,"email":email,"salt":salt,"password_hash":digest}
                users.append(user);write_json(USERS_FILE,users)
            self.login_session({"id":user["id"],"role":"user","name":name,"username":username})
            return
        if path == "/api/login":
            identity=str(data.get("identity","")).strip().lower();password=str(data.get("password",""))
            users=read_json(USERS_FILE,[])
            user=next((u for u in users if identity in (u.get("username","").lower(),u.get("email","").lower()) and u.get("salt") and u.get("password_hash")),None)
            if not user: return self.respond({"error":"نام کاربری یا رمز عبور اشتباه است."},401)
            _,digest=hash_password(password,user["salt"])
            if not secrets.compare_digest(digest,user["password_hash"]): return self.respond({"error":"نام کاربری یا رمز عبور اشتباه است."},401)
            self.login_session({"id":user.get("id",user.get("username",user.get("email"))),"role":"user","name":user["name"],"username":user.get("username","")})
            return
        if path == "/api/admin-login":
            password=str(data.get("password",""))
            hashes=read_json(ADMIN_HASHES_FILE,[])
            valid=False
            for item in hashes:
                _,candidate=hash_password(password,item.get("salt",""))
                if secrets.compare_digest(candidate,item.get("password_hash","")):
                    valid=True; break
            if not valid: return self.respond({"error":"رمز مدیر اشتباه است."},401)
            self.login_session({"id":"admin","role":"admin","name":"مدیر سایت","username":"admin"})
            return
        if path == "/api/request":
            user=self.require("user");plan=str(data.get("plan",""))
            if plan not in PLAN_PRICES: raise ValueError("اشتراک انتخاب‌شده معتبر نیست.")
            try: months=int(data.get("months", 1))
            except (TypeError, ValueError): raise ValueError("مدت اشتراک معتبر نیست.")
            if months not in PLAN_PRICES[plan]: raise ValueError("این مدت برای اشتراک انتخاب‌شده تعریف نشده است.")
            amount=PLAN_PRICES[plan][months]
            with LOCK:
                rows=read_json(REQUESTS_FILE,[])
                if any(r["user_id"]==user["id"] and r["plan"]==plan and int(r.get("months",1))==months and r["status"]=="pending" for r in rows): raise ValueError("برای این طرح و مدت، درخواست در انتظار دارید.")
                rows.append({"id":secrets.token_hex(8),"user_id":user["id"],"name":user["name"],"username":user.get("username",""),"plan":plan,"months":months,"amount":amount,"status":"pending","created":int(time.time())})
                write_json(REQUESTS_FILE,rows)
            return self.respond({"ok":True,"amount":amount,"months":months},201)
        if path == "/api/admin-decision":
            self.require("admin");rid=str(data.get("id",""));status=str(data.get("status",""))
            if status not in ("approved","rejected"): raise ValueError("وضعیت نامعتبر است.")
            with LOCK:
                rows=read_json(REQUESTS_FILE,[]);found=False
                for row in rows:
                    if row["id"]==rid:
                        row["status"]=status
                        if status == "approved":
                            months=max(1,min(12,int(row.get("months",1))))
                            row["approved_at"]=int(time.time())
                            row["expires_at"]=row["approved_at"] + months*30*24*60*60
                        found=True;break
                if not found: raise ValueError("درخواست پیدا نشد.")
                write_json(REQUESTS_FILE,rows)
            return self.respond({"ok":True})
        if path == "/api/chat-use":
            user, _ = self.session()
            cfg = self.plan_config(user) if user and user.get("role") == "user" else dict(PLAN_CONFIG["free"], plan="free")
            today = datetime.now(LOCAL_TZ).date().isoformat() if LOCAL_TZ else time.strftime("%Y-%m-%d")
            if user and user.get("role") == "user":
                identity = "user:" + str(user.get("id"))
            else:
                ip = self.client_address[0] if self.client_address else "unknown"
                identity = "guest:" + hashlib.sha256(ip.encode("utf-8")).hexdigest()
            daily_limit = cfg["daily_chats"]
            with LOCK:
                usage = read_json(CHAT_USAGE_FILE, {})
                entry = usage.get(identity, {})
                count = int(entry.get("count", 0)) if entry.get("date") == today else 0
                if daily_limit is not None and count >= daily_limit:
                    return self.respond({"allowed": False, "remaining": 0, "limit": daily_limit, "plan":cfg["plan"], "faq_limit":cfg["faq_limit"], "message":f"سهمیه روزانه {daily_limit} چت شما تمام شده است. برای ارتقای دسترسی، اشتراک تهیه کنید."}, 429)
                count += 1
                usage[identity] = {"date": today, "count": count}
                write_json(CHAT_USAGE_FILE, usage)
            return self.respond({"allowed": True, "unlimited": daily_limit is None, "used": count, "remaining": None if daily_limit is None else max(0,daily_limit-count), "limit":daily_limit, "faq_limit":cfg["faq_limit"], "plan":cfg["plan"], "plan_label":cfg["label"]})
        if path == "/api/chat-history":
            user=self.require("user")
            cid=str(data.get("id",""))[:80]
            if not cid: raise ValueError("شناسه گفتگو معتبر نیست.")
            messages=data.get("messages",[])
            if not isinstance(messages,list) or len(messages)>300: raise ValueError("تعداد پیام‌های گفتگو معتبر نیست.")
            clean=[]
            for m in messages:
                if not isinstance(m,dict): continue
                role="user" if m.get("role")=="user" else "assistant"
                content=str(m.get("content",""))[:12000]
                if content: clean.append({"role":role,"content":content,"time":int(m.get("time",time.time()))})
            title=str(data.get("title","گفتگوی جدید"))[:100]
            with LOCK:
                rows=read_json(CHAT_HISTORY_FILE,{})
                mine=rows.setdefault(str(user["id"]),[])
                existing=next((x for x in mine if x.get("id")==cid),None)
                record={"id":cid,"title":title,"updated":int(time.time()),"messages":clean}
                if existing: mine[mine.index(existing)]=record
                else: mine.insert(0,record)
                rows[str(user["id"])]=sorted(mine,key=lambda x:x.get("updated",0),reverse=True)[:100]
                write_json(CHAT_HISTORY_FILE,rows)
            return self.respond({"ok":True})
        if path == "/api/chat-history-delete":
            user=self.require("user");cid=str(data.get("id",""))
            with LOCK:
                rows=read_json(CHAT_HISTORY_FILE,{})
                rows[str(user["id"])]=[x for x in rows.get(str(user["id"]),[]) if x.get("id")!=cid]
                write_json(CHAT_HISTORY_FILE,rows)
            return self.respond({"ok":True})
        if path == "/api/logout":
            _,sid=self.session()
            SESSIONS.pop(sid,None)
            self.send_response(200);self.send_header("Set-Cookie","khab_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0")
            body=b'{"ok":true}';self.send_header("Content-Type","application/json; charset=utf-8");self.send_header("Content-Length",str(len(body)));self.end_headers();self.wfile.write(body);return
        self.send_error(404)

    def login_session(self,user):
        sid=secrets.token_urlsafe(32);SESSIONS[sid]=user
        self.send_response(200);self.send_header("Set-Cookie",f"khab_session={sid}; HttpOnly; SameSite=Lax; Path=/")
        self.send_header("Content-Type","application/json; charset=utf-8");self.send_header("Cache-Control","no-store")
        body=b'{"ok":true}';self.send_header("Content-Length",str(len(body)));self.end_headers();self.wfile.write(body)

    def respond(self,payload,status=200):
        body=json.dumps(payload,ensure_ascii=False).encode("utf-8")
        self.send_response(status);self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Content-Length",str(len(body)));self.send_header("Cache-Control","no-store")
        self.end_headers();self.wfile.write(body)

if __name__=="__main__":
    print("\\nKHAB Garage: http://127.0.0.1:8000")
    print("برای توقف سرور Ctrl+C را بزنید.\\n")
    ThreadingHTTPServer(("127.0.0.1",8000),Handler).serve_forever()
