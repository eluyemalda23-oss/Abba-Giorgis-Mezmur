መዝሙር — Ethiopian Orthodox Hymn Collection
============================================

HOW TO OPEN
Double-click index.html. It works offline in any modern browser (Chrome, Edge, Firefox, Safari).
Keep the "mezmur" folder next to index.html, because that is where the audio files are.

FEATURES
- Play, pause, previous, next, back 15 seconds, forward 15 seconds, drag to seek
- Shuffle, repeat (off / all / one), playback speed (0.75x to 1.5x), volume and mute
- Search by hymn title, artist or any word in the lyrics (matches are highlighted)
- Favorites that are saved in the browser
- Larger or smaller lyrics, copy lyrics, print a clean lyric sheet
- Light and dark themes (follows the device, or tap the sun/moon button)
- Remembers the last hymn and where you stopped, even after closing the page
- Phone lock-screen and headset button controls
- Mini player on phones when you scroll down the list
- Keyboard shortcuts (press ? on the page to see them)
- Share one hymn with a link ending in #hymn-3 (the hymn's number in the list)

KEYBOARD SHORTCUTS
Space or K  play / pause        N / P  next / previous hymn
Left/Right  back / forward 5s   J / L  back / forward 15s
Up/Down     volume              M  mute
S  shuffle                      R  repeat
F  favorite                     /  search

FILES
index.html  page layout and icons
style.css   design (light and dark themes, phone layout, print layout)
app.js      player and library features
songs.js    hymn titles, audio paths and lyrics  <-- edit this to add hymns
mezmur/     audio files

ADDING A NEW HYMN
1. Copy the .m4a file into the "mezmur" folder.
2. Open songs.js and copy one of the entries, for example:

    "14": {
      title: "Hymn name",
      artist: "Artist name",
      audio: "mezmur/file name.m4a",
      lyrics: [
        ["First line", "Second line"],
        ["Next verse line 1", "Next verse line 2"]
      ]
    }

   Each inner [ ... ] is one verse. Keep the commas between entries.
3. Save and reload the page. The count and numbers update by themselves.

ABOUT THE AUDIO FILE TYPE (.m4a)
The original files were named .mp3 but are really AAC audio in an MP4 container (M4A).
A computer can play that, but iPhones and Safari refuse a file whose name says .mp3 when it is
really M4A. So the files are now named .m4a, which every browser and phone plays.
Keep the extension matching the real type: use .m4a for M4A/AAC audio, and .mp3 only for real MP3 files.

CHECK THIS: AN AUDIO FILE THAT IS NOT USED
The hymn ጊዮርጊስ አጥቀጥከ (number 10) currently shows "No audio" because its audio path in songs.js is empty.
The folder "mezmur" contains a file, ketketke.m4a, that no hymn uses. It is probably the audio for this hymn.
Listen to it, and if it is correct, change this line in songs.js (hymn "10"):
    audio: "",
to:
    audio: "mezmur/ketketke.m4a",
Then reload the page.

NOTE ABOUT FONTS
The page loads the Noto Ethiopic fonts from Google Fonts when online. Offline, it falls back to
the Ethiopic font installed on the device (for example Nyala on Windows).

FAVORITES FROM THE OLD VERSION
Favorites saved by the previous version are converted automatically the first time you open this one.
