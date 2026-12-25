# HouseParty Games

Open [index.html](./index.html) directly in a modern browser. All site files are local. There is no build, installation or account setup.

## Play Sketch Relay

Gather at least two players, a pen and paper or a whiteboard. Add names in drawing order. Medium and 90 seconds are selected initially. You can change the time in the lobby or before each turn.

1. Pass the device to the drawer. Keep it private until the timer starts. If casting, hide the shared display during word selection.
2. Pick one of three words or request new ones. Review the clue and tap **Start timer** before showing everyone the screen.
3. Draw while the others guess. Tap **Someone got it** or wait for the buzzer. Select all correct guessers for one point each, or choose **Nobody guessed**.
4. Tap **Done** to see the scores. Choose the next difficulty and continue, or end the game to see the winners. **Play again** resets scores and decks with the same players and settings.

Soft ticks start at 10 seconds. The last five ticks are higher and louder, followed by a buzzer at zero. Buttons give sound feedback and a short vibration on supported devices. The speaker button mutes both sound and vibration.

The house logo returns home. Progress and sound preferences are stored in this browser when local storage is available. Reloading pauses an active timer. Some browsers restrict storage for local files. Screen wake lock depends on browser support and permissions.

## GitHub Pages

Once the files are in the repository root on main, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select **main** and **/ (root)**, then **Save**. Open the site URL shown by GitHub after deployment.

## Word list

The 500 prompts were hand-selected from [mvark’s Skribbl-words.csv](https://gist.github.com/mvark/9e0682c62d75625441f6ded366245203), trimmed, lowercased and deduplicated. Only letters and digits count toward Easy (3–5), Medium (6–8) and Hard (9+). Each difficulty has its own shuffled deck.

## Add a game

Load a classic script before js/app.js in index.html and add its exported object to the games array in js/app.js. Follow js/sketch.js for the card metadata, serializable state and event handlers. Use relative paths for assets.
