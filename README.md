# Cursor Pets · ตัวตามเมาส์

155 followers for your mouse in twelve groups: cats, dogs, small animals, farm, forest, safari, birds, water and ice, scales and wings, fantasy, vehicles (a steam train that lays its own rails, a tuk-tuk, a flying saucer) and odd things (a runaway toilet roll, a wobbling pudding, a robot vacuum with a kitten on top). In English and Thai.

Every cat, dog and other animal also has a home on the web page: a cat condo, a dog bed, a running wheel, a pond, a hot spring, a bird stand, a tree house, sunny rocks, an ice floe, a hay bed or a carrot patch. Add it, and the pet lives and plays there on its own until you call it back. You can dress them too: hats, glasses, scarves, shirts, a cape or wings. Each pet remembers its own clothes. A duck walks with her ducklings in a row. Throw a ball, give a snack, make them dance or call out, and bring up to two friends along.

**Live:** https://thiraphat-ps-dev.github.io/cursor-pets/

[![Cursor Pets in 29 seconds: a cat, a steam train, a toilet roll and others chasing the mouse](media/cursor-pets.webp)](https://thiraphat-ps-dev.github.io/cursor-pets/media/cursor-pets.mp4)

Click the picture for the full clip with music.

มีให้เลือก 155 ตัว ทั้งแมว หมา สัตว์ป่า นก มังกร รถไฟ ตุ๊กตุ๊ก ไปจนถึงทิชชู่ที่กลิ้งหนี แต่ละตัวขยับไม่เหมือนกัน

![Some of the followers: cat, dog, snake, dragon, koi, butterfly, ghost, paper plane, jian and dao](og.png)

Everything is drawn in code on a small canvas. No libraries, no pictures, no network requests.

## What they do

| You | They |
|---|---|
| Move | Run, slither, swim or fly after the pointer |
| Click | Swat, strike, breathe fire or slash |
| Click far away | Leap or thrust to that spot |
| Scroll | Roll, loop or whirl |
| Drag | Hang from the pointer. With a sword, you hold the grip |
| Shake | Get dizzy |
| Wait | Wander off on their own, sniff, dig, hunt, play tag with a friend, then find a place to sleep. A dog comes back at once; a cat takes its time |

Each one has its own pointer to chase, such as a fish for the cat. A switch brings the normal arrow back.

## Browser extension

`extension/` puts the same pets on any web page in Chrome or Edge. It is not in a store. Download it from the web page, unzip it, open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and pick the folder. It asks to run on every site so the pet can walk there. It reads pointer movement, clicks and scrolling only, and sends nothing anywhere. Links and text boxes keep their usual pointers. You can switch it off for a single site.

## Desktop app (test version)

`desktop/` lets the pets walk over the whole desktop on macOS and Windows. It has every follower, clothes, a ball, snacks, homes and up to two friends. You choose them by picture in a window of their own. It can open with the computer, and hides while something is full screen. It draws 60 pictures a second while something moves and fewer at rest, or an even 30 if you choose to save power. While you place a home, the app takes the clicks until you click once; the rest of the time every click goes to the window below. Files and first-run steps are on the [releases page](https://github.com/thiraphat-ps-dev/cursor-pets/releases). It is not signed with a paid certificate, so the system warns you the first time. It uses mouse movement, clicks and scrolling. The listener library can also see key presses; the app ignores them, and stores or sends nothing.

## How it was checked

In Microsoft Edge on Windows with scripted mouse input: every pet, every move, both languages, phone-size layout, and the extension on a test page. Not tested on a physical phone, or in Safari or Firefox. The desktop app is opened on GitHub's Mac and Windows machines for every build, with the real pointer moving; see `desktop/test/`.

## Build

```
node build.mjs
```

| Folder | What it holds |
|---|---|
| `core/` | `base` projection, eyes and effects · `cat` the four-legged skeleton and the dogs · `zoo` cats and the other animals · `chain` snake, dragon, koi · `blade` swords · `flyers` butterfly, ghost, paper plane · `pilot` pointer handling |
| `src/` | The web page and the icon source |
| `extension/` | The browser extension |
| `desktop/` | The macOS and Windows app, built by GitHub Actions |

To add a pet, register it in `PETS` with its names, moves and a `make(x, y)`, and give it a pointer in `BAIT`.

MIT licence.
