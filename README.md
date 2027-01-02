# Micawber’s

A small bookstore and coffee shop on Fifth Avenue in New York, across from Central Park, by day, in the evening or at night, with a fire going and somewhere to sit. From a couple of doors down it looks shut up and forgotten; walk up to it and it comes to life. It is made to walk around in on a Meta Quest 3. It runs in the Quest's own browser, so there is nothing to install, and it opens in any ordinary browser too. Not a game, and not a real place, though the name and the sign over the pavement are those of Micawber’s Books in St. Paul, Minnesota, which closed in 2019. It is a companion to [The Runaway Anchor VR](https://github.com/bcgordon/runaway-anchor-vr), made to look as real as the headset can keep up with.

## Getting around
| | Quest 3 | Computer or phone |
|---|---|---|
| Move | Push either thumbstick to 12 o'clock to aim, let go to jump there. Or point at the floor and pull the trigger (or pinch). | Click or tap the floor. Arrow keys or WASD step. |
| Turn | Turn your head, or push either thumbstick left or right | Drag |
| Sit down | Point at a seat and pull the trigger | Click a seat |
| Play a CD | Point at the screen over the CD player. The drawer takes the disc in before the music starts | Click the screen |
| Play an album | Point at one on the shelves over the CD player. Signed in to Plex, they are your own. The Shuffle button under them puts up others | Click it |
| Order a drink | Point at the little card on the coffee counter, or the chalkboard behind it, pull the trigger, and choose from the menu | Click the card |
| Pick something up | Reach for it, or point at it, and hold the grip or the trigger. Let go to put it down | Click it, then click a table |
| Point at something, or give a thumbs up | Close your hand on the grip and lift your finger off the trigger to point. Leave that finger on and lift your thumb instead for a thumbs up. Without controllers, just do it | |
| Jump to any place | Look at the watch on your left wrist and poke it with a finger of your other hand. A plan of the shop opens over it: touch a place, or point at it and pull the trigger. Poke the watch again to fold it up | The buttons at the bottom |
| Open or shut the door | Take hold of its handle, or point at it and pull the trigger | Click or tap the door |
| Change the time of day | Press B or Y, or a button on the brass plate by the door | Daylight, Evening or Night, top left (or T) |
| Change the lamps in the shop | Press A or X, or a button on the other brass plate by the door | Bright, Warm or Candlelight, under the hours (or L) |
| Have a friend over | The small screen by the door | Friends, top right |
| See how the headset is keeping up | Press both thumbsticks in | P |

You move in a blink, so nothing slides past you. A line comes from your hand only while you point at something you can press. If you are sitting down at home, you still stand here at full height.

The music is four house tunes, or your own from Plex: press "Sign in to Plex". The sign-in stays in your own browser, and nothing is sent anywhere but to Plex and your own server.

## A friend
Press Friends, then Invite a friend, and send them the link or the ten letters. They come from a headset, a computer or a phone, and nobody gets in until you let them. In a headset there is nothing to take off: the small screen by the door has Invite a friend, I have a code (with letters to press) and your name. A name is asked for once, and your browser remembers it.

Once the two of you have met, neither needs a code again: press their name and it rings, if they have the shop open. They still have to let you in. Your browser remembers up to twelve friends, in one list for all six places on lifeinthemeadow.com, so somebody you met in another of them is on it here too. Nobody else has the list, and Forget takes one off it. On the plan over your watch a friend is a red button with their first letter: press it to go to them.

You see each other with your heads and hands moving, pointing and thumbs up included (there are no legs, and nothing between the upper arm and the hand, because a headset can't tell where those are), and hear each other from where you stand. The hour, every lamp you can set and the doors are the same for both, and so is whatever either of you picks up: hand it over, or take it out of the other's hand, and two glasses that touch, clink.

Music and films are the same for both too, in step: what one of you puts on, the other hears or sees, and either of you can pause or skip it. Nothing is played down the line, so a poor connection doesn't make it stutter. Each side plays it for itself: a house tune from its own copy, and a song, a film or a show from Plex if both of you can get to the server it is on, also when that is one of you sharing it with the other. If only one of you can, that side hands it on ahead of time, in pieces. Neither side learns which other servers the other has. The address of your Plex, your sign-in and your library never leave your side.

Everybody here is solid crystal, with a mask, glasses, hair and clothes to choose from under How you look.

The two of you are connected straight to each other, and what is said and done goes only between you. Two services introduce the two browsers, both at once, so that one of them can be out of order (`src/introduce.js`): our own small one on Cloudflare (`introductions/` in the runaway-anchor-vr repo) and a public one, PeerJS. They see how to reach each side, and never hear a name, a code, or the secret that two friends ring each other with. The shop only contacts them when you invite or knock, or while there is a friend who could ring.

## How it works
All the light is worked out ahead of time, on a Mac, and stored, once for each time of day (`src/times.js`): how much falls on every surface, and which way most of it comes from. The headset only looks it up. The shapes are packed the same way (`public/shapes`), so opening the app builds nothing.

- `src/` is the app, and the drawings of the place it is made from (`src/world`, `src/things.js`)
- `tools/` makes what is in `public/`: `shoot.mjs` works out the light, `shapes.mjs` packs the shapes, `pictures.py` shrinks the pictures, `hands.mjs` models the hands (yours, and everybody else's), `gallery.mjs` puts the paintings on one sheet, `seats.mjs` measures every seat against its cushion. They need the full-size pictures and furniture in `raw/`, which is not kept here; `tools/downloads.json` lists where each one comes from
- `src/meet.js` brings two people together, `src/friends.js` is what they see of it, `src/crystal.js` and `src/body.js` draw and move a person, and `public/person` holds what they wear
- `src/cards.js` is what there is to order, `src/drink.js` pours it, `src/serve.js` puts up the menu, `src/carry.js` is about picking things up, `src/loose.js` lists what can be picked up that was always there, and `src/round.js` keeps all that the same for two
- `src/hands.js` is your own two hands, and `src/signs.js` knows when they point or give a thumbs up
- `src/watch.js` is the wristwatch, `src/chart.js` the plan that opens over it, and `src/mates.js` remembers friends
- `src/duet.js` keeps the music the same for both and `src/matinee.js` the films, `src/tape.js` plays a friend's song in step, `src/parcel.js` hands songs and films on in pieces, and `src/kin.js` finds out which Plex servers both can get to
- `tools/check.mjs` tries everything with a pretend Quest 3 and a pretend Plex (`CLOUD=1` on a machine without a screen)

`npm install`, then `npm run dev`. `tools/online.sh` builds it and puts it online, from the `gh-pages` branch.

## Credits
Surfaces, furniture and sky from [Poly Haven](https://polyhaven.com) (CC0). The paintings from the [Art Institute of Chicago](https://www.artic.edu) (public domain, CC0). [three.js](https://threejs.org) (MIT) and [hls.js](https://github.com/video-dev/hls.js) (Apache 2.0). The bones of the hands, and the pretend headset, from Meta's [iwer](https://github.com/meta-quest/immersive-web-emulation-runtime) (MIT). Lato (OFL). The people and their clothes are made from Microsoft's [Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars (MIT, notice in `public/person`). Their hair, and the sweater, are from the [MakeHuman community](http://www.makehumancommunity.org), thinned for the headset: Long waves, Half back, 1940s waves, Shoulder length and the 1950s updo by Elvaerwyn ([CC BY](https://creativecommons.org/licenses/by/4.0/)); the rest, and the sweater by toigo, CC0. Every other shop name, and every book and record, is made up. The sign is copied, in admiration, from a photograph of the real one; the app has no connection with that shop.
