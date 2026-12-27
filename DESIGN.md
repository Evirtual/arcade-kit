# Design guide

What the games in the arcade usually share, so a player who knows one finds their way in the others. A new game starts
from this list. Most of it came from playing the games on a real phone.

**These are defaults, not strict rules.** A game may do it differently when that suits the game better, and nothing here
blocks a release by itself. Chime Rush 40 is the example: a slot machine has its controls at the bottom, so its Menu is
there too, and it has no top row at all on a phone. What counts is that a difference is chosen, not an accident.

## The screen

- **One safe zone.** Distances to the phone's bars and camera come from `css/safe-zone.css`: `--safe-top`,
  `--safe-bottom` and `--safe-side`. No fixes for one phone model.
- **In the middle.** On a phone held sideways the game has the same room left and right, whichever side the camera is
  on. The one exception: on a very small screen, when centring would make the game too small to tap, it may move over
  as far as that needs, never under a bar.
- **The game gets the space.** When a screen is taller or wider, the board, table or reels grow, not the gaps. Few
  boxes around things.
- **Backgrounds fill the screen**, under the bars too, and end in the colour of the bar they meet.
- **Sizes that scale** for big parts (`vw`, `dvh`, container units, `clamp()`); pixels for small text and tap areas.

## The top row

- Menu on the left, the game's name in the middle, sound on the right. Jade Lattice has pause there, and
  Chime Rush 40 has no such row.
- **Back and ? come together.** The question mark shows only where there is a back button. On a first screen there is
  neither, and the rules are in the Menu.
- **Android's back gesture does what the back arrow does.** What lies on top closes first (Menu, question, celebration),
  then it goes one screen back, and only from the first screen does it leave the game. The app hears back in
  its own `app/native.js`; the website and the installed web version need one history entry while there is a step to go
  back to. The two must not count double.

## The Menu

- On an upright phone it fills the screen, and its title and X sit on the same line as the game's own top row, so
  nothing jumps when it opens.
- **Rules are easy to find**, under the name Rules, with prizes or winning combinations first where a game has them.
- **The version is the last line of the Menu, on every tab**: "Version 1.0.11 · 27 Dec 2026", the same number on the
  website and in the app. The arcade shows it on the back of each cabinet.
- Android's back button and Esc close it.

What is inside follows one pattern, in each game's own colours:

- **Sections with headings.** Each group in a tab has a short heading in Bungee, small, in the game's accent colour, and
  the space between groups is the same all the way down.
- **Numbers are tiles**: a big value with a small label under it, two or three in a row, not a sentence with numbers in
  it. Words agree with the number: "1 spin", "2 spins".
- **What is going on now is a card**: a heading and labelled fields, such as level, time and mistakes.
- **A setting is a row**: its name on the left, the switch or choice on the right, and any help text under the name, at
  least 13px and easy to read against the background.
- **Choices such as levels and themes** have a readable name; a second line under it is at least 12px.
- **Type sizes**: normal text is 14 to 15px, and nothing is smaller than 12px.
- **Buttons sit in a grid or fill the width**, not loose on a line.
- **No large empty part.** What is in a tab stays together. A short tab gets something the player can use, such as the
  current game, the results so far or quick settings, not filler.
- **The website offers the Android app**: `https://arcade.edgarasneverdauskas.com/apk/<name>.apk`, called a test app, with
  its size. Inside the Android app itself (`window.Capacitor`) it is hidden.

## Text

- **Same place, same style.** A line that shows different messages keeps one size, weight, case, spacing and position.
- No word alone on a last line, and no text cut off or spilling out, also with the largest amounts.
- Say the name, not the kind: a boss is "Old Lanternjaw", not "Boss: Old Lanternjaw".
- Headings are in Bungee, everything else in Rubik.

## Touch and movement

- Buttons are at least 40px high and wide. Board squares and number keys may be smaller where the screen leaves no
  choice.
- Nothing jumps. What moves with the finger keeps moving smoothly when the next thing takes over.
- When a phone lags, change how something is drawn, not what the player sees. [PERFORMANCE.md](PERFORMANCE.md) has the rest.
- `prefers-reduced-motion` is respected.

## Honest numbers

- Show the true number, also when a friendlier one is possible. An estimate says it is one.
- Sums on screen add up: a rounded number is not shown inside a sum that then looks wrong.
- Credits, where a game has them, are free: nothing is bought, bet with real money or cashed out, and the game says so.

## Tests

- Each game tests what it chose to do in its own `tests/ui.html`: upright and sideways, with bars faked through
  `--safe-area-inset-*`, on small and large screens.
- Compare positions and sizes within the same page, not with numbers saved from another computer: browsers and fonts
  differ, and players have older browsers too.
- **Cover everything, not only the example.** List every state, every order a player can do things in and every animation,
  then check them all. Look at the pictures too, also in the middle of a movement: a thing must start where it was, end
  where it belongs and move the way it would in real life. Say what was not checked.
- A new test must fail on the old code.
