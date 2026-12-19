"""
Server preview lokal untuk web-app (port 8080) dengan proxy /api.php ke hosting asli
agar login akun MySQL, data sensor, panen, & pengaturan bisa langsung dites di localhost
tanpa terkena blokir CORS browser.
"""
import http.server
import socketserver
import urllib.request
import urllib.error

PORT = 8090
REMOTE_API = "http://kumbungjamurklp6.trpl24ab.com/api.php"


class ProxyHandler(http.server.SimpleHTTPRequestHandler):
    def _proxy_api(self):
        query = ""
        if "?" in self.path:
            query = "?" + self.path.split("?", 1)[1]
        target_url = REMOTE_API + query

        length = int(self.headers.get("Content-Length", 0) or 0)
        body = self.rfile.read(length) if length > 0 else None

        req = urllib.request.Request(
            target_url,
            data=body,
            method=self.command,
            headers={
                "Content-Type": self.headers.get("Content-Type", "application/json"),
                "Accept": "application/json",
                "User-Agent": "TaniJamur-LocalPreview/1.0",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = resp.read()
                self.send_response(resp.status)
                self.send_header("Content-Type", resp.headers.get("Content-Type", "application/json; charset=utf-8"))
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
        except urllib.error.HTTPError as e:
            data = e.read()
            self.send_response(e.code)
            self.send_header("Content-Type", e.headers.get("Content-Type", "application/json; charset=utf-8"))
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        except Exception as e:
            msg = ('{"ok":false,"message":"Proxy gagal menghubungi hosting: ' + str(e).replace('"', "'") + '"}').encode("utf-8")
            self.send_response(502)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(msg)))
            self.end_headers()
            self.wfile.write(msg)

    def do_GET(self):
        if self.path.startswith("/api.php"):
            return self._proxy_api()
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith("/api.php"):
            return self._proxy_api()
        self.send_error(405)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()


if __name__ == "__main__":
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), ProxyHandler) as httpd:
        print(f"Tani Jamur Web Preview berjalan di http://localhost:{PORT} (Proxy -> {REMOTE_API})")
        httpd.serve_forever()
