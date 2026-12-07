# Glitch Script 2.1

**C++ in a cyber style that kids can read.** You write `.glsc` files, the `glitch` tool turns them into normal C++ and runs them with `g++`.

> About the name: the old name Glitch++ clashed with `g++`, the GNU C++ compiler, so the language is now **Glitch Script**, file ending **`.glsc`**, command **`gs`** (also available as **`glitchscript`**). Heads-up: on Linux and Mac `gs` is also the command of Ghostscript; use `glitchscript` there if both are installed. The Windows installer registers `.glsc` as a real file type.

## Start
```
glitch new hello                 # makes hello.glsc
glitch run hello.glsc              # builds and runs it
glitch play hello.glsc             # the runner: runs it, then a menu (run again / edit / make .exe / quit)
# or just double-click a .glsc file, or drag it onto glitch.cmd
glitch check hello.glsc            # only looks for mistakes
glitch convert hello.glsc exe      # makes a real program: hello.exe on Windows (hello elsewhere)
glitch convert hello.glsc exe -o game.exe   # choose the name
glitch convert hello.glsc cpp      # writes the C++ (hello.cpp)
glitch show hello.glsc             # prints the C++
# without the installer, use:  node glitch.js run hello.glsc   (or the name glitchscript)
```
You need Node.js and g++ (`sudo apt install g++`, `xcode-select --install` on Mac, MSYS2/MinGW on Windows).

## The whole language on one page
| Glitch Script | What it does | C++ it becomes |
|---|---|---|
| `## note` | a note for you | `// note` |
| `boot { ... }` | where the program starts | `int main() { ... }` |
| `say a, b;` | print, then a new line | `std::cout << a << " " << b << "\n";` |
| `show a, b;` | print, no new line | `std::cout << ...;` |
| `say;` | an empty line | `std::cout << "\n";` |
| `ask x;`  `ask line name;` | read a value / a whole line | `std::cin >> x;`  `std::getline(...)` |
| `let x = 5;` | make a name (any kind of value) | `auto x = 5;` |
| `num` `bignum` `decimal` | whole number, huge number, number with a point | `int` `long long` `double` |
| `flag` `on` `off` | yes/no value | `bool` `true` `false` |
| `words`  `glyph` | text, one letter | `std::string`  `char` |
| `list<num> xs = {1,2};` | a list | `std::vector<int>` |
| `nothing` | no value | `void` |
| `func add(num a, num b) -> num { }` | make a function | `int add(int a, int b) { }` |
| `func hello() { }` | a function that gives nothing back | `void hello() { }` |
| `bot Robot { words name; }` | a thing with its own values and moves | `struct Robot { ... };` |
| `loop 5 times { }` | do it 5 times | `for (...) { }` |
| `loop i from 1 to 10 { }` (`step 2`) | count up | `for (int i = 1; i <= 10; i += 1)` |
| `loop i from 10 down to 1 { }` | count down | `for (int i = 10; i >= 1; i--)` |
| `loop each x in list { }` | every item in a list | `for (auto& x : list)` |
| `loop forever { }` | until you `break;` | `while (true) { }` |
| `if (...) { } otherwise { }` | choose | `if ... else` |
| `elsewhen (...) { }` | another choice | `else if` |
| `and` `or` `not` | combine yes/no values | same (C++ already has them) |

Everything else is normal C++, so as kids learn they can use real C++ side by side: `if`, `while`, `break`, `return`, `+ - * / %`, `==`, `&&`.

**Reserved words** (don't use them as names): `boot func bot loop times each forever from to down step let say show ask line otherwise elsewhen num bignum decimal flag words glyph nothing list on off`.

## Free tools in every program
`random(1, 6)` a random whole number · `chance(25)` true 25% of the time · `wait(1.5)` pause (seconds) · `clear_screen()` · `len(x)` how long a word or list is · `str(x)` turn anything into words · `pick(list)` a random item
`key()` read one key press without waiting (0 if none; lower-case) · `home()` move the cursor to the top-left · `hide_cursor()` `show_cursor()` · `repeat("-", 10)` repeat words · `add_front(list, x)` `remove_last(list)`
**Internet:** `http_get(url)` `http_post(url, body)` `http_put(url, body)` `http_patch(url, body)` `http_delete(url)` (each can take a list of headers as a last item) · `http_status()` the answer code of the last call (200 ok, 0 = no internet) · `json_text(text, "key")` pull one simple value out of an answer
`cyan("x")` `pink("x")` `lime("x")` `amber("x")` `red("x")` `dim("x")` neon colours · `banner("x")` a glowing box · `glitchy("x", 20)` scramble some letters

## Friendly errors
Mistakes show as **SIGNAL LOST**, with your line number, the line itself, and a hint in plain words (missing `;`, unknown name, a `{` too many, wrong kind of value...). Lines always match your `.glsc` file, because the translation never moves a line.

## Examples (in `examples/`)
`hello` · `guess` (a guessing game) · `battle` (bots fighting) · **`snake`** (the classic, in real time) · `lists` · `oops` (mistakes on purpose, to see the errors)

## Limits (honest)
- One statement can span lines, but `loop`/`func` headers must be on one line.
- Templates with commas inside `say` (like `map<a,b>`) can confuse argument splitting.
- It is a translator, not a new compiler: speed and behaviour are C++'s.

## Windows installer (.msi)
`GlitchScript-2.1.0.msi` installs Glitch Script to `C:\Program Files\Glitch Script`, adds it to PATH (open a NEW terminal, then type `glitch run hello.glsc`) and registers **.glsc** as a real file type: it gets the Glitch Script icon, **the installer makes Glitch Script the default program for .glsc**: double-click runs the program with the runner menu, right-click offers **Make .exe** and **Edit**. Uninstall removes all of it.

- The small installer needs **Node.js** and a C++ compiler (**g++** or clang++) already installed.
- The **self-contained** installer (`GlitchScript-2.1.0-full.msi`, about 125 MB) bundles Node.js and a C++ compiler (Zig), so nothing else is needed. Build it with `./build-full.sh` (needs `apt install wixl msitools unzip`, npm and pip).
- `GLITCHPP_CXX=clang++` tells Glitch Script which compiler to use.
- Not tested on a real Windows PC yet (it was built and checked on Linux). If something is off, please report what Windows says.

### What the self-contained installer puts on the computer
(Their open-source licenses are in the `licenses` folder, visible, next to Glitch Script.)
Everything Glitch Script needs travels inside the installer, so nobody has to install Node.js or g++: a private copy of **Node.js** and a **C++ compiler (Zig, which is built on clang)**. They are installed as **hidden files** next to Glitch Script in `C:\Program Files\Glitch Script` (`node.exe` and the `zig` folder), only used by Glitch Script, and removed when you uninstall. They are hidden just to keep the folder tidy for kids; to see them, turn on "Hidden items" in File Explorer. The first program you run after installing takes a little longer (the compiler prepares its C++ library once).

## Databases (Firebase and Cloudflare)
Glitch Script programs can talk to online databases over the internet with the `http_...` tools (they use `curl`, which Windows 10+, Mac and Linux already have).
- **Firebase Realtime Database:** see `examples/firebase.glsc`. Firebase answers plain web requests: write with `http_put(DB + "/path.json", data)`, read with `http_get(DB + "/path.json")`. Your database *rules* in the Firebase console decide who may do what.
- **Cloudflare D1:** a D1 database has no web address of its own, so put a small Worker in front of it (the `xaviar-api` starter) and call the Worker: see `examples/cloudflare.glsc`. The Worker's rules (and its secret key) decide who may do what.
- **Keep secrets private.** Do not put a secret key in a `.glsc` file that you share or publish. A key inside a program that other people run can be read by them.
- Tested against local stand-ins (`node test-net.js`), not yet against real Firebase or Cloudflare accounts.
