// Earth Over Time 2 · Living Worlds — Windows launcher (2.2.1).
// Serves the web app (embedded in this .exe) on 127.0.0.1 and opens it in its own window
// (Microsoft Edge or Google Chrome "app" mode, else the default browser).
//
// The server stays up as long as a window is open: the page sends a small "alive" request every
// 5 seconds, and the launcher quits about 3 minutes after the last window has closed (minimised windows only check in about once a minute).
// (2.2.0 waited for the browser process instead; Edge hands the window to another process and
// exits at once, so the server stopped and the window showed "127.0.0.1 refused to connect".)
package main

import (
	"bytes"
	"embed"
	"fmt"
	"io/fs"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"sync/atomic"
	"time"
)

//go:embed all:app
var appFS embed.FS

const basePort = 47321

var lastBeat atomic.Int64

const beat = `<script>(function(){function b(){fetch('/__alive',{cache:'no-store'}).catch(function(){})}b();setInterval(b,5000);document.addEventListener('visibilitychange',b)})();</script>`

func browsers() []string {
	out := []string{}
	for _, rel := range [][]string{{"Microsoft", "Edge", "Application", "msedge.exe"}, {"Google", "Chrome", "Application", "chrome.exe"}} {
		for _, env := range []string{"ProgramFiles(x86)", "ProgramFiles", "LocalAppData"} {
			if d := os.Getenv(env); d != "" {
				p := filepath.Join(append([]string{d}, rel...)...)
				if st, err := os.Stat(p); err == nil && !st.IsDir() {
					out = append(out, p)
				}
			}
		}
	}
	return out
}

func ours(port int) bool {
	c := http.Client{Timeout: 800 * time.Millisecond}
	r, err := c.Get("http://127.0.0.1:" + strconv.Itoa(port) + "/__eot")
	if err != nil {
		return false
	}
	r.Body.Close()
	return r.StatusCode == 200
}

func main() {
	dir := filepath.Join(os.Getenv("LOCALAPPDATA"), "EarthOverTime2")
	if os.Getenv("LOCALAPPDATA") == "" {
		dir = filepath.Join(os.TempDir(), "EarthOverTime2")
	}
	os.MkdirAll(dir, 0o755)
	if f, err := os.OpenFile(filepath.Join(dir, "launcher.log"), os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o644); err == nil {
		log.SetOutput(f)
		defer f.Close()
	}
	log.Println("Earth Over Time 2 launcher 2.2.1 starting")

	sub, err := fs.Sub(appFS, "app")
	if err != nil {
		fatal("The app files are missing from this program: " + err.Error())
	}
	index, err := fs.ReadFile(sub, "index.html")
	if err != nil {
		fatal("index.html is missing from this program: " + err.Error())
	}
	index = bytes.Replace(index, []byte("</body>"), []byte(beat+"</body>"), 1)

	files := http.FileServer(http.FS(sub))
	mux := http.NewServeMux()
	mux.HandleFunc("/__eot", func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("ok")) })
	mux.HandleFunc("/__alive", func(w http.ResponseWriter, r *http.Request) {
		lastBeat.Store(time.Now().Unix())
		w.Header().Set("Cache-Control", "no-store")
		w.Write([]byte("ok"))
	})
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		lastBeat.Store(time.Now().Unix())
		w.Header().Set("Cache-Control", "no-cache")
		if r.URL.Path == "/" || r.URL.Path == "/index.html" {
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.Write(index)
			return
		}
		files.ServeHTTP(w, r)
	})

	port, already := 0, false
	var ln net.Listener
	for p := basePort; p < basePort+10; p++ {
		l, err := net.Listen("tcp", "127.0.0.1:"+strconv.Itoa(p))
		if err == nil {
			ln, port = l, p
			break
		}
		log.Printf("port %d busy: %v", p, err)
		if ours(p) {
			port, already = p, true
			break
		}
	}
	if port == 0 {
		fatal("Earth Over Time 2 could not open a local port (47321–47330). Another program may be using them, or security software is blocking local connections.")
	}
	url := "http://127.0.0.1:" + strconv.Itoa(port) + "/"
	if !already {
		srv := &http.Server{Handler: mux}
		go func() {
			if err := srv.Serve(ln); err != nil && err != http.ErrServerClosed {
				log.Println("server stopped:", err)
			}
		}()
		// make sure the server answers before the window opens
		for i := 0; i < 40 && !ours(port); i++ {
			time.Sleep(100 * time.Millisecond)
		}
		log.Println("serving on", url)
	} else {
		log.Println("already running on", url)
	}

	prof := filepath.Join(dir, "profile")
	os.MkdirAll(prof, 0o755)
	opened := false
	for _, b := range browsers() {
		cmd := exec.Command(b, "--app="+url, "--user-data-dir="+prof, "--window-size=1280,800",
			"--no-first-run", "--no-default-browser-check", "--autoplay-policy=no-user-gesture-required")
		if err := cmd.Start(); err != nil {
			log.Println("could not start", b, err)
			continue
		}
		log.Println("opened window with", b)
		go cmd.Wait()
		opened = true
		break
	}
	if !opened {
		log.Println("no Edge or Chrome found; using the default browser")
		if err := exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start(); err != nil {
			log.Println("default browser failed:", err)
		}
	}
	if already {
		return
	}

	// keep serving while any window sends its heartbeat
	start := time.Now().Unix()
	lastBeat.Store(start)
	for {
		time.Sleep(3 * time.Second)
		now := time.Now().Unix()
		if now-start > 60 && now-lastBeat.Load() > 180 {
			log.Println("no open window for 3 minutes; exiting")
			return
		}
	}
}

func fatal(msg string) {
	log.Println("FATAL:", msg)
	showError("Earth Over Time 2", msg+"\n\nYou can also play online at https://rajat-ed.github.io/eot2/")
	fmt.Fprintln(os.Stderr, msg)
	os.Exit(1)
}
