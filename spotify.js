let currentSong = new Audio();
let songs = [];
let currentSongIndex = 0;
let localSongs = {};

function secondsToMinutesSeconds(seconds) {
    if (isNaN(seconds) || seconds < 0) {
        return "00:00";
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    const formattedMinutes = String(minutes).padStart(2, '0');
    const formattedSeconds = String(remainingSeconds).padStart(2, '0');

    return `${formattedMinutes}:${formattedSeconds}`;
}

async function getSongs() {
    try {
        let a = await fetch("Songs/"); // Use relative path for better live-server support
        if (!a.ok) throw new Error("Fetch failed");
        let response = await a.text();
        let div = document.createElement("div");
        div.innerHTML = response;
        let as = div.getElementsByTagName("a");
        let fetchedSongs = [];
        
        for (let index = 0; index < as.length; index++) {
            const element = as[index];
            if (element.href.endsWith(".mp3")) {
                let fileName = element.href.split("/").pop().split("%5C").pop();
                fetchedSongs.push(fileName);
            }
        }
        if (fetchedSongs.length === 0) throw new Error("No mp3s found in fetch");
        return fetchedSongs;
    } catch (error) {
        // Fallback robustly so this works even if run directly from the filesystem (no server)
        return [
            "4_Aadmi_1.mp3",
            "Beamer.mp3",
            "Chele_Chapte_1.mp3",
            "Gede(KoshalWorld.Com).mp3",
            "Goli.mp3",
            "Not_Guilty_1.mp3",
            "Number%20Plate(KoshalWorld.Com).mp3",
            "Smarun_Bande_1.mp3",
            "Syahi%20Chapter%202.mp3"
        ];
    }
}

// Update the list highlight
function updateActiveSongHighlight() {
    const listItems = document.querySelectorAll(".songList li");
    listItems.forEach((li, idx) => {
        if (idx === currentSongIndex) {
            li.classList.add("active");
        } else {
            li.classList.remove("active");
        }
    });
}

function playMusicByIndex(index, pause = false) {
    if (index < 0 || index >= songs.length) return;
    
    currentSongIndex = index;
    let track = songs[currentSongIndex];
    
    // Relative path referencing Songs folder (case-sensitive) or local Object URL
    if (localSongs && localSongs[track]) {
        currentSong.src = localSongs[track];
    } else {
        currentSong.src = "Songs/" + track;
    }
    
    if (!pause) {
        currentSong.play();
        document.getElementById("play").src = "icon/pause.svg";
    }
    
    // Decode URI and remove extension for clean display
    let decodedName = decodeURIComponent(track).replace(".mp3", "");
    
    document.querySelector(".songInfo").innerHTML = decodedName;
    document.querySelector(".songTime").innerHTML = "00:00 / 00:00";
    
    updateActiveSongHighlight();
}

function renderPlaylist() {
    let songUl = document.querySelector(".songList").getElementsByTagName("ul")[0];
    songUl.innerHTML = "";
    
    // Populate Left Sidebar List
    for (const [index, song] of songs.entries()) {
        let cleanName = decodeURIComponent(song).replace(".mp3", "");
        songUl.innerHTML += `
             <li>
                <img class="invert" src="icon/music.svg" alt="MusicIcon">
                <div class="info">
                    <div>${cleanName}</div>
                    <div>Artist Name</div>
                </div>
                <div class="playNow">
                    <span>Play</span>
                    <img class="invert" src="icon/play.svg" alt="PlayIcon">
                </div>
            </li>`;
    }

    // Populate Right Cards
    let cardUL = document.querySelector(".card-cont");
    const image = [
        "1.jpg", "2.jpeg", "3.jpg", "4.jpeg",
        "5.jpg", "6.jpg", "7.jpg", "8.jpg", "9.jpg"
    ];

    cardUL.innerHTML = "";
    for (const [index, song] of songs.entries()) {
        let cleanName = decodeURIComponent(song).replace(".mp3", "");
        let imgSrc = index < image.length ? `image/${image[index]}` : `image/music.png`;
        
        cardUL.innerHTML += `
        <div class="card" data-index="${index}">
            <div class="play">
                <i class="fa-solid fa-play"></i>
            </div>
            <img src="${imgSrc}" alt="Cover Image">
            <div>${cleanName}</div>
        </div>`;
    }

    // Attach Click Event for List
    Array.from(document.querySelectorAll(".songList li")).forEach((li, idx) => {
        li.addEventListener("click", () => {
            playMusicByIndex(idx);
        });
    });

    // Attach Click Event for Cards
    Array.from(document.querySelectorAll(".card")).forEach(card => {
        card.addEventListener("click", () => {
            let idx = parseInt(card.getAttribute("data-index"));
            playMusicByIndex(idx);
        });
    });
}

async function main() {
    songs = await getSongs();
    
    if (songs.length > 0) {
        playMusicByIndex(0, true);
    }
   
    renderPlaylist();

    // Dynamic Folder Loading Logic
    const addFolderBtn = document.getElementById("addFolderBtn");
    const folderInput = document.getElementById("folderInput");
    
    if (addFolderBtn && folderInput) {
        addFolderBtn.addEventListener("click", () => {
            folderInput.click();
        });
        
        folderInput.addEventListener("change", (e) => {
            const files = Array.from(e.target.files).filter(file => file.name.toLowerCase().endsWith(".mp3"));
            if (files.length === 0) {
                alert("No MP3 files found in the selected folder.");
                return;
            }
            
            // Clean up previous blob URLs to prevent memory leak
            for (let key in localSongs) {
                URL.revokeObjectURL(localSongs[key]);
            }
            localSongs = {};
            songs = [];
            
            files.forEach(file => {
                const name = file.name;
                songs.push(name);
                localSongs[name] = URL.createObjectURL(file);
            });
            
            // Rerender UI
            renderPlaylist();
            
            // Auto play the first loaded song
            if (songs.length > 0) {
                playMusicByIndex(0, true);
            }
        });
    }
    
    // Playbar Attachments
    const playBtn = document.getElementById("play");
    const previous = document.getElementById("previous");
    const next = document.getElementById("next");
    const rightPre = document.getElementById("rightPre");
    const rightNex = document.getElementById("rightNex");

    playBtn.addEventListener("click", () => {
        if (currentSong.paused) {
            currentSong.play();
            playBtn.src = "icon/pause.svg";
        } else {
            currentSong.pause();
            playBtn.src = "icon/play.svg";
        }
    });

    currentSong.addEventListener("timeupdate", () => {
        let pro = (currentSong.currentTime / currentSong.duration) * 100;
        document.querySelector(".songTime").innerHTML = `${secondsToMinutesSeconds(currentSong.currentTime)} / ${secondsToMinutesSeconds(currentSong.duration)}`;
        document.querySelector(".circle").style.left = pro + "%";
    });

    document.querySelector(".seekBar").addEventListener("click", (e) => {
        let percent = (e.offsetX / e.target.getBoundingClientRect().width) * 100;
        document.querySelector(".circle").style.left = percent + "%";
        currentSong.currentTime = ((currentSong.duration) * percent) / 100;
    });

    // Search Logic
    document.getElementById("searchInput").addEventListener("input", (e) => {
        let query = e.target.value.toLowerCase();
        let matchCount = 0;
        
        // Filter Left Sidebar List
        const listItems = document.querySelectorAll(".songList li");
        listItems.forEach(li => {
            let songName = li.querySelector(".info div:first-child").innerHTML.toLowerCase();
            if (songName.includes(query)) {
                li.style.display = "flex";
            } else {
                li.style.display = "none";
            }
        });
        
        // Filter Right Cards
        const cards = document.querySelectorAll(".card");
        cards.forEach(card => {
            // Using lastElementChild to reliably target the div containing the name
            let songName = card.lastElementChild.innerHTML.toLowerCase();
            if (songName.includes(query)) {
                card.style.display = "block";
                matchCount++;
            } else {
                card.style.display = "none";
            }
        });

        // Toggle Empty State Messages
        const noMatchMsg = document.getElementById("noMatchMsg");
        const noMatchSidebar = document.getElementById("noMatchSidebar");
        
        if (noMatchMsg) {
            noMatchMsg.style.display = matchCount === 0 ? "block" : "none";
        }
        if (noMatchSidebar) {
            noMatchSidebar.style.display = matchCount === 0 ? "block" : "none";
        }
    });

    // Mobile Hamburger logic
    document.querySelector(".hamBur").addEventListener("click", () => {
        document.querySelector(".left").style.left = "0";
        console.log("Clicked")
    });
  
    document.querySelector(".close").addEventListener("click", (e) => {
        e.stopPropagation();
        document.querySelector(".left").style.left = "-120%";
        console.log("Someone clicked")
    });

    // Previous and Next Logic globally fixed
    const playPrevious = () => {
        if (currentSongIndex - 1 >= 0) {
            playMusicByIndex(currentSongIndex - 1);
        }
    };

    const playNext = () => {
        if (currentSongIndex + 1 < songs.length) {
            playMusicByIndex(currentSongIndex + 1);
        } else {
            playMusicByIndex(0); // Optional loop back to start
        }
    };

    previous.addEventListener("click", playPrevious);
    rightPre.addEventListener("click", playPrevious);
    
    next.addEventListener("click", playNext);
    rightNex.addEventListener("click", playNext);
    
    // Auto play next on end
    currentSong.addEventListener("ended", playNext);

    // Volume Logic
    const volumeRange = document.querySelector('input[name="volume"]');
    const mute = document.getElementById("mute");
    let previousVolume = 1;

    volumeRange.addEventListener("input", (e) => {
        currentSong.volume = parseFloat(e.target.value) / 100;
        if (currentSong.volume === 0) {
            mute.src = "icon/mute.svg";
        } else {
            mute.src = "icon/volume.svg";
        }
        previousVolume = currentSong.volume;
    });

    mute.addEventListener("click", () => {
        if (currentSong.volume > 0) {
            mute.src = "icon/mute.svg";
            previousVolume = currentSong.volume;
            currentSong.volume = 0;
            volumeRange.value = 0;
        } else {
            mute.src = "icon/volume.svg";
            currentSong.volume = previousVolume > 0 ? previousVolume : 1;
            volumeRange.value = currentSong.volume * 100;
        }
    });

    // Setup Premium Modals for Sign up / Log in
    setupModals();
}

function setupModals() {
    const modal = document.getElementById("customModal");
    const closeBtn = document.getElementById("closeModal");
    const loginBtns = document.querySelectorAll(".login, .sign");
    
    loginBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            modal.classList.add("active");
        });
    });

    closeBtn.addEventListener("click", () => {
        modal.classList.remove("active");
    });
    
    // Close on overlay click
    modal.addEventListener("click", (e) => {
        if(e.target === modal) {
            modal.classList.remove("active");
        }
    });
}

main();
