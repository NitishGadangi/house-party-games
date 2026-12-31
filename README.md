# HouseParty Games

Open [index.html](./index.html) directly in a modern browser. All site files are local. There is no build, installation or account setup.

## Players and groups

On the home screen, open **Manage players**. Add names under **Players**, then choose **Groups → Create group**. Name your group, select its members and save. You can also add new names as you go. Search narrows the list, and **Select all** and **Deselect all** apply to the visible names.

- Both games load the most recently created or selected group. Choose a different group in the lobby or use **Clear selection** to start from scratch and forget the default.
- **Select players** lets you adjust the lineup for one game. Adding a new name saves it to the directory. Removing someone from the lobby leaves the saved group unchanged. Use **Save as new group** to keep a different lineup.
- Sketch Relay needs at least two players. Find the Imposter needs 3–12. For a larger group, choose who will play in the lobby.
- Renaming a player updates every group. Deleting a player removes them from all groups. Deleting a group keeps its players. **Clear all players and groups** leaves sound and vibration preferences intact.

Names and memberships stay in this browser’s local storage on this device. Anyone using the same browser profile can see them. Other devices and the local and hosted versions have separate directories. Clearing site data removes the directory. Clearing cached files alone usually leaves it intact.

## Play Sketch Relay

### Individual (default)

Gather at least two players, a pen and paper or a whiteboard. Add names in drawing order. Medium and 90 seconds are selected initially. You can change the time in the lobby or before each turn.

1. Pass the device to the drawer. Keep it private until the timer starts. If casting, hide the shared display during word selection.
2. Pick one of three words or request new ones. Review the clue and tap **Start timer** before showing everyone the screen.
3. Draw while the others guess. Tap **Someone got it** or wait for the buzzer. Select all correct guessers for one point each, or choose **Nobody guessed**.
4. Tap **Done** to see the scores. Choose the next difficulty and continue, or end the game to see the winners. **Play again** resets scores and decks with the same players and settings.

### Team Battle

Choose **Team Battle** with at least four players. The lobby splits the lineup into two teams. Rename them, shuffle, or use the arrows to move players. Keep at least two players per team. An extra player is fine. Team changes leave the saved group untouched.

1. Set the timer and difficulty. A random team draws first. Teams alternate turns and each rotates through its own drawers in the order shown.
2. Pass the device to the opposing team to choose a word. Keep it private and turn off screen sharing. The next screen hides the choice until the drawer taps **Show my word**.
3. Tap **Start timer** and draw on paper. Only the drawer’s teammates guess. Tap **Guessed it!** and confirm to give the drawing team 1 point. **Back to drawing** cancels an accidental tap. If the clock reaches zero, the opposing team gets 1 point.
4. **Show scores** shows the next drawer and lets you adjust difficulty. End whenever you like. The game warns you if one team has drawn more often. Equal scores are a draw. **Play again** keeps the teams and settings, resets the scores and decks, and picks a fresh starting team.

Reloading during private word selection or preview returns to the corresponding handoff. Reloading a running round pauses it with the same clues.

## Play Find the Imposter

Use one device with 3–12 players. Turn off screen sharing during private cards. Choose a category or keep Random and set a discussion time from 60 to 300 seconds (default 120). Choose a mode before starting or under **Change settings** between rounds.

- **Classic** is the default. One player sees “You are the Imposter” instead of the group word. You can turn off the category hint.
- **Undercover** gives everyone a word and the same category. One player gets a related word, such as Tiger when the others get Lion. Either word can go to the Imposter. Nobody sees a role until the vote. Both words are revealed when the vote is confirmed.

1. Drag the handles in the lobby to match the seating order, or focus a handle and use the up and down arrows. This leaves the saved group unchanged. Pass the device in that order. Each player taps to read their card, then hides it. Keep your card private.
2. Start with the randomly chosen player and follow the seating order. Go around twice, giving one short clue per turn without saying the word.
3. Start the discussion timer. When time runs out or someone taps **Vote now**, point together at one suspect. Discuss ties and point again before confirming a name.
4. Confirming the vote reveals the Imposter and awards points immediately. If caught, everyone except the Imposter earns 1 point each. If the Imposter escapes, only the Imposter earns 1 point.
5. Choose the next category directly on the scoreboard, or keep the current selection. Use **Change settings** for mode, hint and discussion time. **Play again** resets scores and word decks with the same players and settings.

Random picks one of eight categories with equal probability. Each has 30 pairs. Both modes draw from the same shuffled category deck, so switching modes preserves progress. The Imposter draw is 70% uniform. For the other 30%, the game randomly draws two different players and picks whoever has been the Imposter fewer times. Ties are random. Anyone can be picked twice in a row, and the first clue-giver is chosen independently.

Both modes share the same turn counts within a game. Refreshing or changing settings keeps those counts. **Play again** starts fresh. Games saved before turn tracking began count only the most recent Imposter when they resume.

## Play Truth or Dare

Add 2–12 players or select a saved group. Arrange the names clockwise, starting at the top of the circle. Choose who gives dares in the lobby or before any first spin.

1. Tap the bottle or **Spin the bottle**. The neck points at the player who chooses **Truth** or **Dare**.
2. Anyone can ask a truth question. For a dare, **Everyone** lets the group decide. **Random player** spins again to choose one other player to give the dare.
3. Make up the questions and dares together. Tap **Next round** to continue or **End game** to see each player’s choices. The recap counts choices, with no scores or rankings.

The two spins use separate turn histories and the same 70/30 draw as Find the Imposter. The second spin excludes the recipient. Reloading finishes a spin with its original result. **Play again** keeps the seating and dare setting, and clears both histories and the recap.

## Shared controls and privacy

Refreshing a private Imposter card returns to the same player's handoff. Each game has a separate local save. Returning home clears the current game after confirmation if in progress. Secrets are hidden in the interface but can be inspected in browser storage, so use a trusted device.

Soft ticks start at 10 seconds. The last five ticks are higher and louder, followed by a buzzer at zero. Buttons give sound feedback and a short vibration on supported devices. The speaker controls sound only. The phone button independently toggles vibration and appears when the browser exposes the Vibration API. Both settings default to on and are saved across games and visits.

The house logo returns home. Progress and sound preferences are stored in this browser when local storage is available. Reloading pauses an active timer. Some browsers restrict storage for local files. Screen wake lock depends on browser support and permissions.

## GitHub Pages

Once the files are in the repository root on main, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select **main** and **/ (root)**, then **Save**. Open the site URL shown by GitHub after deployment.

## Sketch Relay word list

The 500 prompts were hand-selected from [mvark’s Skribbl-words.csv](https://gist.github.com/mvark/9e0682c62d75625441f6ded366245203), trimmed, lowercased and deduplicated. Only letters and digits count toward Easy (3–5), Medium (6–8) and Hard (9+). Each difficulty has its own shuffled deck.

## Add a game

Load a classic script before js/app.js in index.html and add its exported object to the games array in js/app.js. Follow js/sketch.js for the card metadata, serializable state and event handlers. Use relative paths for assets.
