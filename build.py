#!/usr/bin/env python3
"""Tiny dependency-free build: minify src/css + src/js into hashed files and point the HTML at them.
Run after editing anything in src/:   python3 build.py
Edit files in src/ only; css/ and js/ are generated. Needs Python 3 (and Node only for the optional syntax check)."""
import hashlib, glob, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)

# ---------------- CSS ----------------
def min_css(s):
    out, i, n = [], 0, len(s)
    while i < n:
        c = s[i]
        if c in "\"'":                                   # string
            j = i + 1
            while j < n and s[j] != c:
                j += 2 if s[j] == "\\" else 1
            out.append(s[i:j + 1]); i = j + 1
        elif s.startswith("/*", i):                      # comment
            i = s.find("*/", i + 2); i = n if i < 0 else i + 2
        elif s.startswith("url(", i):                    # url(...) kept verbatim
            j = s.find(")", i); out.append(s[i:j + 1]); i = j + 1
        else:
            out.append(c); i += 1
    s = "".join(out)
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"\s*([{};,>])\s*", r"\1", s)             # safe separators
    s = re.sub(r":\s+", ":", s)
    s = re.sub(r"\s*!\s*important", "!important", s)
    s = s.replace(";}", "}")
    return s.strip()

# ---------------- JS ----------------
WORD = re.compile(r"[A-Za-z0-9_$]")
REGEX_PREV = set("(,=:[!&|?{};+-*%<>~^") 
KEYWORDS = {"return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else"}

def min_js(src):
    out = []                    # list of tokens (strings)
    i, n = 0, len(src)
    def scan_template(i):
        j = i + 1
        while j < n:
            ch = src[j]
            if ch == "\\": j += 2; continue
            if ch == "`": return j + 1
            if ch == "$" and src[j + 1:j + 2] == "{":
                j += 2; depth = 1
                while j < n and depth:
                    ch = src[j]
                    if ch in "\"'": j = scan_string(j); continue
                    if ch == "`": j = scan_template(j); continue
                    if ch == "{": depth += 1
                    elif ch == "}": depth -= 1
                    j += 1
                continue
            j += 1
        raise ValueError("unterminated template")
    def scan_string(i):
        q = src[i]; j = i + 1
        while j < n and src[j] != q:
            j += 2 if src[j] == "\\" else 1
        return j + 1
    def prev_sig():
        for t in reversed(out):
            if t not in (" ", "\n"): return t
        return ""
    ws_nl = False; ws_sp = False
    def flush():
        nonlocal ws_nl, ws_sp
        if ws_nl: out.append("\n")
        elif ws_sp: out.append(" ")
        ws_nl = ws_sp = False
    while i < n:
        c = src[i]
        if c in " \t\r": ws_sp = True; i += 1; continue
        if c == "\n": ws_nl = True; i += 1; continue
        if src.startswith("//", i):
            j = src.find("\n", i); i = n if j < 0 else j; continue
        if src.startswith("/*", i):
            j = src.find("*/", i + 2); seg = src[i:j]; i = j + 2
            if "\n" in seg: ws_nl = True
            else: ws_sp = True
            continue
        flush()
        if c in "\"'": j = scan_string(i); out.append(src[i:j]); i = j; continue
        if c == "`": j = scan_template(i); out.append(src[i:j]); i = j; continue
        if c == "/":
            p = prev_sig()
            if p == "" or (p[-1] in REGEX_PREV and p not in ("++", "--") and not p.endswith(")")) or p in KEYWORDS:
                j = i + 1; in_cls = False
                while j < n:
                    ch = src[j]
                    if ch == "\\": j += 2; continue
                    if ch == "[": in_cls = True
                    elif ch == "]": in_cls = False
                    elif ch == "/" and not in_cls: break
                    j += 1
                j += 1
                while j < n and WORD.match(src[j]): j += 1
                out.append(src[i:j]); i = j; continue
        if WORD.match(c) or ord(c) > 127:
            j = i
            while j < n and (WORD.match(src[j]) or ord(src[j]) > 127): j += 1
            out.append(src[i:j]); i = j; continue
        out.append(c); i += 1
    # rebuild: drop spaces/newlines that are not needed
    res = []
    for k, t in enumerate(out):
        if t in (" ", "\n"):
            prev = next((x for x in reversed(res) if x not in (" ", "\n")), "")
            nxt = next((x for x in out[k + 1:] if x not in (" ", "\n")), "")
            if not prev or not nxt: continue
            if t == " ":
                if (WORD.match(prev[-1]) or ord(prev[-1]) > 127 or prev[-1] in "\"'`") and (WORD.match(nxt[0]) or ord(nxt[0]) > 127):
                    res.append(" ")
                elif prev[-1] in "+-" and nxt[0] == prev[-1]: res.append(" ")
                elif prev[-1] == "/" and nxt[0] == "/": res.append(" ")
                continue
            # newline: keep (ASI safety) unless it is clearly redundant
            if prev[-1] in "{([,;" or nxt[0] in "})],": continue
            res.append("\n")
        else:
            res.append(t)
    return "".join(res).strip()

def h(s): return hashlib.sha1(s.encode()).hexdigest()[:8]
def read(p): return open(p, encoding="utf-8").read()

def clean(prefix_dir, name):
    for f in glob.glob(f"{prefix_dir}/{name}.*.*"):
        if re.search(rf"/{re.escape(name)}\.[0-9a-f]{{8}}\.(css|js)$", f): os.remove(f)

def write_hashed(directory, name, ext, text):
    clean(directory, name)
    fn = f"{directory}/{name}.{h(text)}.{ext}"
    open(fn, "w", encoding="utf-8").write(text)
    return fn

os.makedirs("css", exist_ok=True); os.makedirs("js", exist_ok=True)
CSS_MAIN = ["icons", "style", "immersive", "premium", "polish", "refine", "final-fixes", "perf"]
CSS_SUB  = ["icons", "style", "pages", "immersive", "premium", "polish", "refine", "final-fixes", "perf"]
JS_FILES = ["boot", "projects", "scene", "script", "immersive", "premium", "orbit", "pages"]

built = {}
for name, parts in (("main", CSS_MAIN), ("sub", CSS_SUB)):
    built[f"css/{name}"] = write_hashed("css", name, "css", min_css("\n".join(read(f"src/css/{p}.css") for p in parts)))
for name in JS_FILES:
    code = min_js(read(f"src/js/{name}.js"))
    fn = write_hashed("js", name, "js", code)
    r = subprocess.run(["node", "--check", fn], capture_output=True, text=True) if subprocess.run(["which", "node"], capture_output=True).returncode == 0 else None
    if r is not None and r.returncode != 0:
        print("SYNTAX ERROR in", fn, r.stderr); sys.exit(1)
    built[f"js/{name}"] = fn

# ---------------- point HTML at the new files ----------------
pat = re.compile(r'((?:/)?)(css|js)/(main|sub|boot|projects|scene|script|immersive|premium|orbit|pages)\.[0-9a-f]{8}\.(css|js)')
for page in glob.glob("*.html"):
    s = read(page)
    def sub(m):
        key = f"{m.group(2)}/{m.group(3)}"
        return m.group(1) + built[key]
    new = pat.sub(sub, s)
    if new != s: open(page, "w", encoding="utf-8").write(new)

for k, v in built.items(): print(f"{v:32} {os.path.getsize(v):>8} bytes")
