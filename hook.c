// agentpal-hook: the command your AI agents run when something happens.
// It passes the event on to the AgentPal app over a private socket on this Mac, then exits.
// It never prints a decision, never blocks, and always exits 0, so it cannot approve, deny or slow an agent.
#include <ctype.h>
#include <libproc.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/sysctl.h>
#include <sys/time.h>
#include <sys/un.h>
#include <unistd.h>

static pid_t parent_of(pid_t p) {
  struct kinfo_proc k; size_t n = sizeof k; int mib[4] = {CTL_KERN, KERN_PROC, KERN_PROC_PID, p};
  return sysctl(mib, 4, &k, &n, NULL, 0) == 0 && n ? k.kp_eproc.e_ppid : 0;
}
static int is_shell(const char *path) {
  const char *b = strrchr(path, '/'); b = b ? b + 1 : path;
  return !strcmp(b, "sh") || !strcmp(b, "bash") || !strcmp(b, "zsh") || !strcmp(b, "dash");
}

// The Claude app names the chat it runs an agent for, so a click on the bubble can go straight to it.
static const char *chat_of(const char *agent) {
  const char *c = getenv("CLAUDE_CODE_HOST_SESSION_ID");
  if (strcmp(agent, "claude") || !c || strncmp(c, "local_", 6) || !c[6] || strlen(c) > 70) return "-";
  for (const char *p = c + 6; *p; p++) if (!isalnum((unsigned char)*p) && *p != '-') return "-";
  return c;
}

int main(int argc, char **argv) {
  const char *agent = argc > 1 ? argv[1] : "agent", *home = getenv("HOME");
  int stop_needs_json = !strcmp(agent, "codex");

  size_t cap = 1 << 16, len = 0; char *buf = malloc(cap); ssize_t r;   // always drain stdin, so the agent never sees a broken pipe
  while (buf && (r = read(0, buf + len, cap - len)) > 0) {
    len += (size_t)r;
    if (len == cap) { char *n = realloc(buf, cap *= 2); if (!n) return 0; buf = n; }
  }
  if (stop_needs_json) fputs("{}\n", stdout);                          // Codex wants JSON back; an empty object means "no opinion"
  if (!buf || !home) return 0;

  // Who is asking: the agent's own process, and the outermost app it runs in (Terminal, Claude, ChatGPT...).
  pid_t self = 0, app = 0; char path[PROC_PIDPATHINFO_MAXSIZE];
  for (pid_t p = getppid(), i = 0; p > 1 && i < 24; p = parent_of(p), i++) {
    if (proc_pidpath(p, path, sizeof path) <= 0) continue;
    if (!self && !is_shell(path)) self = p;
    if (strstr(path, ".app/Contents/MacOS/")) app = p;
  }
  const char *bundle = getenv("__CFBundleIdentifier"); if (!bundle || strpbrk(bundle, " \n")) bundle = "-";

  struct sockaddr_un a = {.sun_family = AF_UNIX};
  if (snprintf(a.sun_path, sizeof a.sun_path, "%s/Library/Application Support/AgentPal/cat.sock", home) >= (int)sizeof a.sun_path) return 0;
  int s = socket(AF_UNIX, SOCK_STREAM, 0), on = 1; if (s < 0) return 0;
  struct timeval t = {.tv_sec = 1}; setsockopt(s, SOL_SOCKET, SO_SNDTIMEO, &t, sizeof t); setsockopt(s, SOL_SOCKET, SO_NOSIGPIPE, &on, sizeof on);
  if (connect(s, (struct sockaddr *)&a, sizeof a) == 0) {              // fails at once when AgentPal is not running
    char head[512]; int n = snprintf(head, sizeof head, "%s %d %d %s %s\n", agent, self, app, bundle, chat_of(agent));
    if (n > 0 && n < (int)sizeof head && write(s, head, (size_t)n) == n)
      for (size_t o = 0; o < len;) { ssize_t w = write(s, buf + o, len - o); if (w <= 0) break; o += (size_t)w; }
  }
  return 0;
}
