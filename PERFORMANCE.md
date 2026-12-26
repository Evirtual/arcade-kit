# Performance guide

How the games stay smooth and easy on the battery without losing anything the player sees. Like the
[design guide](DESIGN.md), these are defaults, not strict rules: a game may differ when it has measured that its way is
fine.

**First rule: change how something is drawn, not what the player sees.** The same effects, the same timing, the same
score. If a thing can only run well by looking different, that is a choice for the owner, with a picture.

## What we aim for

The phone sets the pace. A screen that refreshes 60, 90 or 120 times a second leaves about 16, 11 or 8 ms for a frame.
The Pixel 6 (90) is the phone to be smooth on.

| Moment | Aim |
| --- | --- |
| Playing, scrolling, dragging | No visible stutter; nearly every frame within the phone's own time |
| The busiest moment (a big win, a chain of explosions, all powers at once) | No frame over 50 ms after the first few moves (the first use of an effect is often slower), and late frames never several in a row |
| A tap | Something visible within 100 ms |
| Waiting for the player | Next to no work: only the small movements the game chose to have |
| Hidden: behind a full screen or the Menu, or the app in the background | No animation, no drawing, no sound |

These are goals, not measurements. Numbers from a computer are estimates; only a phone proves them.

## Moving things

- Animate `transform` and `opacity`. Animating `filter`, `box-shadow`, `background`, `left`, `top`, `width` or `height`
  can make the phone redraw the thing on every frame. For a glow that pulses, draw the glow once on its own layer and
  fade that layer.
- Shadows, blurs and glows on moving things belong in the picture, not in CSS.
- A bar that fills slides or stretches with `transform`; it never animates its `width`. In Pebble Tide that one bar was the
  biggest cause of lag, because it laid out the whole page on every frame.
- `will-change`: measure before adding it and before removing it. Every layer costs memory, but in Pebble Tide taking it
  off the pieces made things worse.
- To play something faster, give its animations shorter times when they are made. Don't go through every running
  animation to change its speed.
- Finished effects are removed from the page straight away.
- **Move by time, not by frame.** A step per frame runs 1.5 times as fast on a 90 Hz screen and twice as fast at 120 Hz.
  Use the time since the last frame, so every phone shows the same speed: the one the game has at 60 Hz (the owner's
  choice, for the coins and keys on the win screens). The movement still uses every frame the screen can show.

## Many things at once

- **Measure the page once, then change it.** Read positions and sizes once per step and reuse them. Reading after each
  change, in a loop, makes the browser lay out the page again each time.
- **Fit texts once per action**, after everything has changed. Velvet River's table measured its texts up to four times
  after every action, and that was its biggest cause of lag; the robots' thinking, the main suspect, was innocent.
- Effects that repeat (drops, sparks, coins) share one canvas and one frame loop, not an element and a timer each.
- On a canvas: draw a picture once at the size it is needed, then copy it. That goes above all for SVG pictures, text
  and gradients. No `shadowBlur`. No more than 2 canvas pixels per screen pixel.
- Making pictures ahead of time: `canvas.toBlob` waits for spare time, so in a page that always moves 28 small pictures
  took over 10 seconds. `toDataURL` took about half a second (Chime Rush 40).
- Set an upper limit for how many effects can be alive, and check what the busiest moment really reaches.
- Start long work (saving, building the next screen) before or after the big moment, not in it.

## Battery

- A frame loop stops when there is nothing left to move.
- Endless animations are few, small and paused when nobody can see them (`visibilitychange`, the Menu, a full screen on
  top).
- No timers that keep checking for something; react to the event.
- The sound engine sleeps after a few quiet seconds and wakes at a touch.
- Take a page that is fully covered out of the drawing (`display: none`): then it costs nothing.
- Lowering the frame rate changes how movement feels, so that is the owner's choice too.

## How to check

1. **Find the busiest real moment** and make it repeatable, with the same seed each time: a win with everything going
   off, the longest chain, the fullest screen. An average hides it.
2. **Measure before changing anything**, at 412×915 and density 2.6, with the processor slowed 4 and 6 times: late
   frames, the longest frame, time in script, layout, paint and drawing, layers, and how many effects are alive. Also
   once in a visible browser window with the graphics card on. One measurement at a time on the computer.
3. **Change one thing, measure again**, and keep only what helps. Say which suspects turned out to be innocent.
   Measure with a slow processor and with slow graphics: a fix can help one and hurt the other. Look at the longest
   frame as well as the average: a fix can make the average better and the big moment worse. A fix that helped one game
   can hurt another: ready-made coin pictures were kept in Lucky Foil and dropped in Chime Rush 40.
4. **Compare the pictures**: the same moment before and after must look the same and end with the same score.
5. **Also measure waiting**: a minute of nothing should cost next to nothing.
6. **Prove it on a phone**, over a cable or Android's wireless debugging. Until then, say "faster in our tests", not
   "fixed".

Good reading: [animations](https://web.dev/articles/animations-overview),
[layers](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count),
[canvas](https://web.dev/articles/canvas-performance),
[power use in games](https://developer.android.com/games/optimize/power).
