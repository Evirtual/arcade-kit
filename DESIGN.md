# Design rules

What every game in the arcade does the same way, so a player who knows one knows them all. A new game starts from
this list. Each rule came from playing the games on a real phone. Change a rule here first, then in the games.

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

- Menu on the left, the game's name in the middle, sound on the right. Exceptions: Jade Lattice has pause there, and
  Chime Rush 40 has its Menu with the controls at the bottom.
- **Back and ? come together.** The question mark shows only where there is a back button. On a first screen there is
  neither, and the rules are in the Menu.

## The Menu

- On an upright phone it fills the screen, and its title and X sit on the same line as the game's own top row, so
  nothing jumps when it opens.
- **Rules are easy to find**, under the name Rules, with prizes or winning combinations first where a game has them.
- The version is in there, so a player can say which one they have.
- Android's back button and Esc close it.

## Text

- **Same place, same style.** A line that shows different messages keeps one size, weight, case, spacing and position.
- No word alone on a last line, and no text cut off or spilling out, also with the largest amounts.
- Say the name, not the kind: a boss is "Old Lanternjaw", not "Boss: Old Lanternjaw".
- Headings are in Bungee, everything else in Rubik.

## Touch and movement

- Buttons are at least 40px high and wide. Board squares and number keys may be smaller where the screen leaves no
  choice.
- Nothing jumps. What moves with the finger keeps moving smoothly when the next thing takes over.
- When a phone lags, change how something is drawn, not what the player sees.
- `prefers-reduced-motion` is respected.

## Honest numbers

- Show the true number, also when a friendlier one is possible. An estimate says it is one.
- Sums on screen add up: a rounded number is not shown inside a sum that then looks wrong.
- Credits, where a game has them, are free: nothing is bought, bet with real money or cashed out, and the game says so.

## Tests

- A rule that can be measured has a test in the game's `tests/ui.html`: upright and sideways, with bars faked through
  `--safe-area-inset-*`, on small and large screens.
- Compare positions and sizes within the same page, not with numbers saved from another computer: browsers and fonts
  differ, and players have older browsers too.
- A new test must fail on the old code.
