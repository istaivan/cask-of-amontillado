/**
 * MusicManager.js
 * Manages all music playback for Cask of Amontillado
 * Features:
 * - Phase 1 & Phase 2 music tracks
 * - Splash screen music
 * - High score music
 * - Music shuffle with 'M' key
 * - Streaming service URL buttons (Spotify, SoundCloud, Tidal, Amazon, Apple)
 * - Volume control
 * - Crossfade between tracks
 */

export class MusicManager {
  constructor() {
    // Audio context for Web Audio API
    this.audioContext = null;
    this.currentTrack = null;
    this.currentGainNode = null;
    this.nextTrack = null;
    this.nextGainNode = null;
    this.isCrossfading = false;
    this.isEnabled = true;
    this.masterVolume = 0.5;
    this.currentPhase = 'splash'; // 'splash', 'phase1', 'phase2', 'highscore', 'cutscene'
    this.currentTrackIndex = -1;
    this.disableSkip = false; // Prevents M key during cutscene
    
    // Music track definitions
    this.tracks = {
      splash: [
        {
          name: "Fortunato's Hope",
          file: 'music/titlebgm.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Milostivъ / Milostivŭ',
          release: '531',
          urls: {
            spotify: '', 
            soundcloud: 'https://soundcloud.com/doug-stoothoff/fortunatos-hope',
            tidal: '',
            amazon: '',
            apple: ''
          }
        }
      ],
      
      phase1: [
        {
          name: 'Rumbling Cave',
          file: 'music/bgm1-01.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'ŠeššEšrā',
          release: '376',
          urls: {
            spotify: 'https://open.spotify.com/track/4P6WXyeujwGarUw250Fx20',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/rumbling-cave-submission-for-weekly-note-composing-jam-2-for-itchio-hosted-by-emscottish-electro-final',
            tidal: 'http://www.tidal.com/track/414224718',
            amazon: 'https://www.amazon.com/dp/B0DV91G6ZB?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/rumbling-cave-submission-for-weekly-note-composing/1793386534?i=1793386535&app=music&ls=1'
          }
        },
        {
          name: 'Wandering The Aubergine Threads Of Madness',
          file: 'music/bgm1-02.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'SalasEsra',
          release: '347',
          urls: {
            spotify: 'https://open.spotify.com/track/3HlVHybvLzP79uxUpEUjkA',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/the-death-knight-01-wandering-the-aubergine-threads-of-madness-impressions-comp-jam-1-hosted-by-kaleoverlord-itchio',
            tidal: 'http://www.tidal.com/track/394919626',
            amazon: 'https://www.amazon.com/dp/B0DKJZMFCS?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/the-death-knight-01-wandering-the-aubergine/1775698184?i=1775698185&app=music&ls=1'
          }
        },
        {
          name: 'Readmittance To Polite Society (Alpha Remaster)',
          file: 'music/bgm1-03.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'ŠeššEšrā',
          release: '43A',
          urls: {
            spotify: 'https://open.spotify.com/track/0fgZbbhfzr7vRYaW8QDEiR',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/readmittance-to-polite-society-alpha-remaster',
            tidal: 'http://www.tidal.com/track/414532633',
            amazon: 'https://www.amazon.com/dp/B0DVCGF6CK?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/readmittance-to-polite-society-alpha-remaster/1793747269?i=1793747270&app=music&ls=1'
          }
        },
        {
          name: 'Encomium Uxoribus - The Quotidian Reality Of Love',
          file: 'music/bgm1-04.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Ḫamišešrā',
          release: '281A',
          urls: {
            spotify: 'https://open.spotify.com/track/4VQgWJGZRE8QIkwNnlRiGE',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/encomium-uxoribus-the-quotidian-reality-of-love-loudness-fix-alpha',
            tidal: 'http://www.tidal.com/track/405831549',
            amazon: 'https://www.amazon.com/dp/B0DQGT6R52?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/encomium-uxoribus-the-quotidian-reality-of-love/1785621266?i=1785621267&app=music&ls=1'
          }
        },
        {
          name: 'Fat Bard Contortions (Alpha Remaster)',
          file: 'music/bgm1-05.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Ḫamišešrā',
          release: '102A',
          urls: {
            spotify: 'https://open.spotify.com/track/3XSsChbARc2ubB4pUscAru',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/fat-bard-contortions-alpha-remaster',
            tidal: 'http://www.tidal.com/track/404526798',
            amazon: 'https://www.amazon.com/dp/B0DPW6W599?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/fat-bard-contortions-alpha-remaster/1784751072?i=1784751073&app=music&ls=1'
          }
        },
        {
          name: 'Axis Of Prestige',
          file: 'music/bgm1-06.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'ŠinEšrā',
          release: '337',
          urls: {
            spotify: 'https://open.spotify.com/track/1m8W64gfIFG7t7CSrLnw1D',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/axis-of-prestige',
            tidal: 'http://www.tidal.com/track/389421947',
            amazon: 'https://www.amazon.com/dp/B0DHX93FDW?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/axis-of-prestige/1773898157?i=1773898401&app=music&ls=1'
          }
        },
        {
          name: 'Platypus (Alpha Remaster)',
          file: 'music/bgm1-07.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Strastьnъ / Strastĭnŭ',
          release: '239A',
          urls: {
            spotify: 'https://open.spotify.com/track/1436NwAXQFPXIxIL6Za1E3',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/platypus-alpha-remaster',
            tidal: 'http://www.tidal.com/track/483871684',
            amazon: 'https://www.amazon.com/dp/B0GBFNB871?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/platypus-alpha-remaster/1863247843?i=1863247844&app=music&ls=1'
          }
        },
        {
          name: 'Given The Stigma Of Sociopathy',
          file: 'music/bgm1-08.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'SexDeka',
          release: '265',
          urls: {
            spotify: 'https://open.spotify.com/track/4DAqeNmYeorPqNWRNG4Jv5',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/given-the-stigma-of-sociopathy',
            tidal: 'http://www.tidal.com/track/352464976',
            amazon: 'https://www.amazon.com/dp/B0CYP4YQBS?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/given-the-stigma-of-sociopathy/1737146940?i=1737146950&app=music&ls=1'
          }
        }
      ],
      
      cutscene: [
        {
          name: 'The Turn Of The Screw',
          file: 'music/turnscrewbgm.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Milostivъ / Milostivŭ',
          release: '532',
          urls: {
            spotify: '',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/the-turn-of-the-screw',
            tidal: '',
            amazon: '',
            apple: ''
          }
        }
      ],
      
      phase2: [
        {
          name: 'How To Stop The Bedrotting',
          file: 'music/bgm2-01.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'SepteDeka',
          release: '276',
          urls: {
            spotify: 'https://open.spotify.com/track/3xgflFrJJr0xwKTllv53UW',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/how-to-stop-the-bedrotting',
            tidal: 'http://www.tidal.com/track/355365501',
            amazon: 'https://www.amazon.com/dp/B0CZK5CH2Z?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/how-to-stop-the-bedrotting/1738851409?i=1738851410&app=music&ls=1'
          }
        },
        {
          name: 'Angst Nearing The Ides',
          file: 'music/bgm2-02.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'SexDeka',
          release: '263',
          urls: {
            spotify: 'https://open.spotify.com/track/11HRYfQ6pD6S1EBQrFBeMJ',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/angst-nearing-the-ides',
            tidal: 'http://www.tidal.com/track/351612381',
            amazon: 'https://www.amazon.com/dp/B0CYP68VXK?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/angst-nearing-the-ides/1735664149?i=1735664150&app=music&ls=1'
          }
        },
        {
          name: 'Spiritual Candy Bar',
          file: 'music/bgm2-03.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'QuattuorDeka',
          release: '222',
          urls: {
            spotify: 'https://open.spotify.com/track/0ZLT8OLIfUifxkwE2uHmVX',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/spiritual-candy-bar',
            tidal: 'http://www.tidal.com/track/339749860',
            amazon: 'https://music.amazon.com/albums/B0CS666L35/?trackAsin=B0CS623TCM&do=play&ref=dm_ff_featurefm',
            apple: 'https://geo.music.apple.com/us/album/spiritual-candy-bar/1725687357?i=1725687358&app=music&ls=1'
          }
        },
        {
          name: 'Liquid Metallic Hydrogen',
          file: 'music/bgm2-04.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'QuattuorDeka',
          release: '224',
          urls: {
            spotify: 'https://open.spotify.com/track/1JDgDvRtUO4yVBv8rILm7h',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/liquid-metallic-hydrogen',
            tidal: 'http://www.tidal.com/track/339993018',
            amazon: 'https://music.amazon.com/albums/B0CSBHJC5H/?trackAsin=B0CSBG6T2Y&do=play&ref=dm_ff_featurefm',
            apple: 'https://geo.music.apple.com/us/album/liquid-metallic-hydrogen/1725927785?i=1725927786&app=music&ls=1'
          }
        },
        {
          name: 'Xuberance 5',
          file: 'music/bgm2-05.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'QuattuorDeka',
          release: '229',
          urls: {
            spotify: 'https://open.spotify.com/track/0VRawFd7Dfk50btwGnT2my',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/xuberance-5',
            tidal: 'http://www.tidal.com/track/341328984',
            amazon: 'https://music.amazon.com/albums/B0CT8VF57G/?trackAsin=B0CT8Y8MH7&do=play&ref=dm_ff_featurefm',
            apple: 'https://geo.music.apple.com/us/album/xuberance-5/1727471518?i=1727471519&app=music&ls=1'
          }
        },
        {
          name: 'I Believe You Promised Me Unpleasantness',
          file: 'music/bgm2-06.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Věrьnъ / Vernu',
          release: '13A',
          urls: {
            spotify: 'https://open.spotify.com/track/5uMMbuQvZypVAH0QCYXOCy',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/i-believe-you-promised-me-unpleasantness-alpha-remaster',
            tidal: 'http://www.tidal.com/track/445277328',
            amazon: 'https://www.amazon.com/dp/B0FDJH1PWS?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/i-believe-you-promised-me-unpleasantness-alpha-remaster/1821373058?i=1821373059&app=music&ls=1'
          }
        },
        {
          name: 'Just Your Little Hypnagogia',
          file: 'music/bgm2-07.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Tišēešrā',
          release: '242A',
          urls: {
            spotify: 'https://open.spotify.com/track/36sX11ErnXBc5bcouKhwYm',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/just-your-little-hypnagogia-alpha',
            tidal: 'http://www.tidal.com/track/433955322',
            amazon: 'https://www.amazon.com/dp/B0F7G2KW27?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/just-your-little-hypnagogia-alpha-remaster/1812628122?i=1812628289&app=music&ls=1'
          }
        },
        {
          name: "Oh That's Really Not Good",
          file: 'music/bgm2-08.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Strastьnъ / Strastĭnŭ',
          release: '512',
          urls: {
            spotify: 'https://open.spotify.com/track/4DJ9ambpTPFYCm58hUtnZA',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/oh-thats-really-not-good',
            tidal: 'http://www.tidal.com/track/488336122',
            amazon: 'https://www.amazon.com/dp/B0GFTSL8HR?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/oh-thats-really-not-good/1867696765?i=1867696768&app=music&ls=1'
          }
        },
        {
          name: 'Neuralink Torpedo Pigeon',
          file: 'music/bgm2-09.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Kantakainen',
          release: '533',
          urls: {
            spotify: '',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/neuralink-torpedo-pigeon',
            tidal: 'http://www.tidal.com/track/336884779',
            amazon: '',
            apple: ''
          }
        },
        {
          name: 'Flow State Ramble',
          file: 'music/bgm2-10.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'TreDeka',
          release: '209',
          urls: {
            spotify: 'https://open.spotify.com/track/31rr83GNha4dXls0uZ4eQd',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/flow-state-ramble',
            tidal: 'http://www.tidal.com/track/336884779',
            amazon: 'https://music.amazon.com/albums/B0CQVVR7F5/?trackAsin=B0CQVVBTYP&do=play&ref=dm_ff_featurefm',
            apple: 'https://geo.music.apple.com/us/album/flow-state-ramble/1722919736?i=1722919737&app=music&ls=1'
          }
        },
        {
          name: 'Turn Of The Screw',
          file: 'music/turnscrewbgm.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Phase Transition',
          release: 'Special',
          urls: {
            spotify: '',
            soundcloud: '',
            tidal: '',
            amazon: '',
            apple: ''
          }
        },
        {
          name: 'Scaling Up In Meatspace',
          file: 'music/bgm2-12.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'SepteDeka',
          release: '274',
          urls: {
            spotify: 'https://open.spotify.com/album/0Hg31DbMg2IspbVJ5CXW5n',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/scaling-up-in-meatspace',
            tidal: 'http://www.tidal.com/track/354557593',
            amazon: 'https://www.amazon.com/dp/B0CZ7LMR1F?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/scaling-up-in-meatspace/1738281783?i=1738281784&app=music&ls=1'
          }
        }
      ],
      
      highscore: [
        {
          name: 'Biáng',
          file: 'music/hiscorebgm.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'ŠinEšrā',
          release: '338',
          urls: {
            spotify: 'https://open.spotify.com/track/0muxoShsjO8gtGcoqdAf26',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/itchio-submission-pixceles-minecraft-project-2024-october',
            tidal: 'http://www.tidal.com/track/390543647',
            amazon: 'https://www.amazon.com/dp/B0DJB784VF?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/bi%C3%A1ng-forest-hills-biome-itch-io-submission-pixceles/1773898157?i=1773898402&app=music&ls=1'
          }
        }
      ]
    };
    
    this.initializeAudioContext();
    this.createMusicUI();
    this.setupKeyboardControls();
  }
  
  initializeAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      console.log('AudioContext initialized successfully');
    } catch (error) {
      console.error('Failed to initialize AudioContext:', error);
      this.isEnabled = false;
    }
  }
  
  createMusicUI() {
    // Add Google Fonts
    const fontLink = document.createElement('link');
    fontLink.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Noto+Music&display=swap';
    fontLink.rel = 'stylesheet';
    document.head.appendChild(fontLink);
    
    // Create music control panel at the bottom
    const panel = document.createElement('div');
    panel.id = 'music-panel';
    panel.style.cssText = `
      position: fixed;
      bottom: 0;
      left: 0;
      width: 100%;
      background: linear-gradient(180deg, rgba(0, 0, 0, 0.85) 0%, rgba(0, 0, 0, 0.95) 100%);
      padding: 8px 0;
      z-index: 10001;
      border-top: 3px solid #8B0000;
      box-shadow: 0 -5px 25px rgba(139, 0, 0, 0.6);
      pointer-events: auto;
      font-family: 'Press Start 2P', cursive;
    `;
    
    // Row 1: Now Playing with bobbing music notes
    const row1 = document.createElement('div');
    row1.style.cssText = `
      text-align: center;
      font-size: 10px;
      color: #ffaa00;
      margin-bottom: 4px;
      line-height: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    `;
    
    row1.innerHTML = `
      <span style="font-family: 'Noto Music', sans-serif; font-size: 16px; color: #ff00ff; animation: bob1 1.5s ease-in-out infinite;">♪</span>
      <span style="color: #aaa;">NOW PLAYING:</span>
      <span id="track-name-display" style="color: #ffaa00;">No Track</span>
      <span style="font-family: 'Noto Music', sans-serif; font-size: 16px; color: #ff00ff; animation: bob2 1.5s ease-in-out infinite;">♪</span>
    `;
    
    // Row 2: Artist name
    const row2 = document.createElement('div');
    row2.style.cssText = `
      text-align: center;
      font-size: 8px;
      color: #888;
      margin-bottom: 4px;
      line-height: 12px;
    `;
    
    row2.innerHTML = `
      <span>by Douglas P Stoothoff</span>
    `;
    
    // Row 3: Release # and Album
    const row3 = document.createElement('div');
    row3.style.cssText = `
      text-align: center;
      font-size: 8px;
      color: #aaa;
      margin-bottom: 6px;
      line-height: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 15px;
    `;
    
    row3.innerHTML = `
      <span>
        <span style="color: #888;">RELEASE #:</span>
        <span id="release-number" style="color: #00ffff; margin-left: 5px;">---</span>
      </span>
      <span style="color: #666;">|</span>
      <span>
        <span style="color: #888;">ALBUM:</span>
        <span id="album-name" style="color: #00ff00; margin-left: 5px;">---</span>
      </span>
    `;
    
    // Row 4: Streaming Service Buttons
    const row4 = document.createElement('div');
    row4.id = 'streaming-buttons';
    row4.style.cssText = `
      display: flex;
      gap: 8px;
      justify-content: center;
      align-items: center;
      margin-top: 6px;
    `;
    
    const services = [
      { name: 'Spotify', color: '#1DB954', shortName: 'SPOT' },
      { name: 'Tidal', color: '#000000', shortName: 'TIDL' },
      { name: 'SoundCloud', color: '#FF5500', shortName: 'SNDCLD' },
      { name: 'Apple', color: '#FC3C44', shortName: 'APPL' },
      { name: 'Amazon', color: '#FF9900', shortName: 'AMZN' }
    ];
    
    // KEYBOARD-ONLY: F3-F8 for streaming services
    const fKeys = ['F3', 'F4', 'F5', 'F6', 'F7', 'F8'];
    
    services.forEach((service, index) => {
      const fKey = fKeys[index];
      const btn = document.createElement('button');
      btn.id = `btn-${service.name.toLowerCase()}`;
      btn.className = 'streaming-btn';
      btn.textContent = `[${fKey}] ${service.shortName}`;
      btn.style.cssText = `
        padding: 6px 10px;
        background: ${service.color};
        border: 2px solid rgba(255, 255, 255, 0.4);
        border-radius: 4px;
        color: white;
        font-family: 'Press Start 2P', cursive;
        font-size: 7px;
        cursor: default;
        transition: all 0.2s;
        font-weight: normal;
        opacity: 0.8;
        min-width: 70px;
        text-align: center;
        pointer-events: none;
      `;
      // MOUSE DISABLED - keyboard only
      // btn.addEventListener('click', ...) - REMOVED
      row4.appendChild(btn);
      
      // Store reference for updating later
      this[`btn${service.name}`] = btn;
    });
    
    // Add global keyboard handler for F3-F8
    this.streamingKeyHandler = (e) => {
      const fKeyIndex = fKeys.indexOf(e.key);
      if (fKeyIndex !== -1 && fKeyIndex < services.length) {
        e.preventDefault();
        const service = services[fKeyIndex];
        this.openStreamingService(service.name.toLowerCase());
      }
    };
    window.addEventListener('keydown', this.streamingKeyHandler);
    
    // Add CSS animations for bobbing notes
    const style = document.createElement('style');
    style.textContent = `
      @keyframes bob1 {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-4px); }
      }
      @keyframes bob2 {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-4px); }
      }
      /* Offset the second note animation */
      @keyframes bob2 {
        0%, 100% { transform: translateY(-2px); }
        50% { transform: translateY(-6px); }
      }
    `;
    document.head.appendChild(style);
    
    panel.appendChild(row1);
    panel.appendChild(row2);
    panel.appendChild(row3);
    panel.appendChild(row4);
    
    document.body.appendChild(panel);
    
    this.musicPanel = panel;
  }
  
  setupKeyboardControls() {
    document.addEventListener('keydown', (e) => {
      if (e.key.toLowerCase() === 'm') {
        // Prevent skip during cutscene music
        if (this.disableSkip) {
          console.log('Music skip disabled during cutscene');
          return;
        }
        this.shuffleMusic();
      }
    });
  }
  
  async loadTrack(trackInfo) {
    if (!this.audioContext || !this.isEnabled) {
      console.warn('Audio system not available');
      return null;
    }
    
    try {
      console.log(`Loading track: ${trackInfo.file}`);
      
      // Try to load the track
      const response = await fetch(trackInfo.file);
      if (!response.ok) {
        console.warn(`Track not found: ${trackInfo.file} (${response.status})`);
        return null;
      }
      
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
      
      console.log(`Track loaded successfully: ${trackInfo.file} (${audioBuffer.duration.toFixed(2)}s)`);
      
      return audioBuffer;
    } catch (error) {
      console.error(`Failed to load track ${trackInfo.file}:`, error);
      return null;
    }
  }
  
  async playTrack(trackInfo, fadeIn = false) {
    if (!this.audioContext || !this.isEnabled) return;
    
    // Resume audio context if suspended (browser autoplay policy)
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    
    const audioBuffer = await this.loadTrack(trackInfo);
    if (!audioBuffer) return;
    
    // If already crossfading, wait for it to complete
    if (this.isCrossfading) {
      console.log('Already crossfading, skipping playTrack');
      return;
    }
    
    // Create new audio source
    const source = this.audioContext.createBufferSource();
    const gainNode = this.audioContext.createGain();
    
    source.buffer = audioBuffer;
    source.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // IMPORTANT: Set onended BEFORE starting playback
    // This ensures the track auto-advances when it naturally completes
    source.onended = () => {
      // Only auto-advance if track ended naturally (not stopped during crossfade)
      if (this.currentTrack === source && !this.isCrossfading) {
        console.log('Track ended naturally, playing next...');
        this.playNext();
      }
    };
    
    // Set initial volume
    gainNode.gain.value = fadeIn ? 0 : this.masterVolume;
    
    // If there's a current track, crossfade
    if (this.currentTrack && this.currentGainNode) {
      this.crossfade(source, gainNode);
    } else {
      // Start playing immediately (first track)
      source.start(0);
      this.currentTrack = source;
      this.currentGainNode = gainNode;
      
      if (fadeIn) {
        gainNode.gain.linearRampToValueAtTime(this.masterVolume, this.audioContext.currentTime + 2);
      }
    }
    
    // Update UI
    this.updateNowPlaying(trackInfo);
  }
  
  crossfade(newSource, newGainNode) {
    this.isCrossfading = true;
    
    const fadeTime = 2; // 2 seconds crossfade
    const now = this.audioContext.currentTime;
    
    console.log('Starting crossfade...');
    
    // Store reference to old track to stop it
    const oldTrack = this.currentTrack;
    const oldGainNode = this.currentGainNode;
    
    // Fade out current track
    if (oldGainNode) {
      oldGainNode.gain.linearRampToValueAtTime(0, now + fadeTime);
    }
    
    // Fade in new track
    newGainNode.gain.value = 0;
    newGainNode.gain.linearRampToValueAtTime(this.masterVolume, now + fadeTime);
    
    // Update current track references BEFORE starting new track
    this.currentTrack = newSource;
    this.currentGainNode = newGainNode;
    
    // Start new track
    newSource.start(0);
    
    // Stop and clean up old track after fade completes
    setTimeout(() => {
      if (oldTrack) {
        try {
          oldTrack.stop();
        } catch (e) {
          // Track may have already ended naturally
        }
      }
      this.isCrossfading = false;
      console.log('Crossfade complete');
    }, fadeTime * 1000 + 100); // Add small buffer
  }
  
  updateNowPlaying(trackInfo) {
    const trackNameDisplay = document.getElementById('track-name-display');
    const releaseNumber = document.getElementById('release-number');
    const albumName = document.getElementById('album-name');
    
    if (trackNameDisplay) trackNameDisplay.textContent = trackInfo.name;
    if (releaseNumber) {
      const release = trackInfo.release || '---';
      releaseNumber.textContent = release !== '---' ? this.toRomanNumeral(release) : '---';
    }
    if (albumName) albumName.textContent = trackInfo.album || '---';
    
    // Update streaming button states
    const services = ['Spotify', 'SoundCloud', 'Tidal', 'Amazon', 'Apple'];
    services.forEach(service => {
      const btn = this[`btn${service}`];
      if (btn) {
        const serviceLower = service.toLowerCase();
        const hasUrl = trackInfo.urls && trackInfo.urls[serviceLower] && trackInfo.urls[serviceLower].trim() !== '';
        
        // Each button is enabled/disabled based on whether it has a URL
        if (!hasUrl) {
          // Disable button visually
          btn.style.opacity = '0.3';
          btn.style.cursor = 'not-allowed';
          btn.disabled = true;
        } else {
          // Enable button
          btn.style.opacity = '0.8';
          btn.style.cursor = 'pointer';
          btn.disabled = false;
        }
      }
    });
  }
  
  toRomanNumeral(str) {
    // Handle alpha suffixes (e.g., "43A", "102A")
    const alphaSuffix = str.match(/[A-Za-z]+$/);
    const numPart = str.replace(/[A-Za-z]+$/, '');
    
    if (!numPart) return str; // Return as-is if no number part
    
    const num = parseInt(numPart);
    if (isNaN(num)) return str; // Return as-is if can't parse
    
    const romanMap = [
      [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
      [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
      [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
    ];
    
    let result = '';
    let remaining = num;
    
    for (const [value, numeral] of romanMap) {
      while (remaining >= value) {
        result += numeral;
        remaining -= value;
      }
    }
    
    return alphaSuffix ? result + alphaSuffix[0] : result;
  }
  
  openStreamingService(service) {
    const tracks = this.tracks[this.currentPhase];
    
    // If no track index yet, initialize to track 0
    if (this.currentTrackIndex < 0) {
      console.log('openStreamingService: Initializing to track 0');
      this.currentTrackIndex = 0;
    }
    
    if (this.currentTrackIndex >= tracks.length) {
      console.warn('openStreamingService: Track index out of bounds');
      return;
    }
    
    const currentTrack = tracks[this.currentTrackIndex];
    const url = currentTrack.urls[service];
    
    if (url && url.trim() !== '') {
      window.open(url, '_blank');
    } else {
      console.warn(`No URL configured for ${service}`);
      this.showUrlNotAvailableMessage(currentTrack.name);
    }
  }
  
  showUrlNotAvailableMessage(trackName) {
    // Create a temporary notification
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      bottom: 70px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(139, 0, 0, 0.95);
      color: #ffaa00;
      padding: 12px 25px;
      border-radius: 8px;
      border: 2px solid #8B0000;
      font-family: 'Press Start 2P', cursive;
      font-size: 8px;
      z-index: 10002;
      box-shadow: 0 0 20px rgba(139, 0, 0, 0.8);
      animation: fadeInOut 3s ease-in-out;
      max-width: 80%;
      text-align: center;
      line-height: 14px;
    `;
    notification.textContent = `STREAMING URLS COMING SOON`;
    
    // Add fade in/out animation if not already added
    if (!document.getElementById('music-notification-style')) {
      const style = document.createElement('style');
      style.id = 'music-notification-style';
      style.textContent = `
        @keyframes fadeInOut {
          0% { opacity: 0; transform: translateX(-50%) translateY(20px); }
          10% { opacity: 1; transform: translateX(-50%) translateY(0); }
          90% { opacity: 1; transform: translateX(-50%) translateY(0); }
          100% { opacity: 0; transform: translateX(-50%) translateY(-20px); }
        }
      `;
      document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    // Remove after animation
    setTimeout(() => {
      if (notification.parentNode) {
        document.body.removeChild(notification);
      }
    }, 3000);
  }
  
  shuffleMusic() {
    const tracks = this.tracks[this.currentPhase];
    if (!tracks || tracks.length === 0) {
      console.log('shuffleMusic: No tracks available');
      return;
    }
    
    // Don't allow shuffle if already crossfading
    if (this.isCrossfading) {
      console.log('shuffleMusic: Already crossfading, skipping');
      return;
    }
    
    const oldIndex = this.currentTrackIndex;
    
    // Pick a random track different from current
    let newIndex;
    do {
      newIndex = Math.floor(Math.random() * tracks.length);
    } while (newIndex === this.currentTrackIndex && tracks.length > 1);
    
    this.currentTrackIndex = newIndex;
    
    console.log(`shuffleMusic: ${oldIndex} -> ${newIndex} (${tracks[newIndex].name})`);
    
    this.playTrack(tracks[newIndex], true);
  }
  
  playNext() {
    const tracks = this.tracks[this.currentPhase];
    if (!tracks || tracks.length === 0) {
      console.log('playNext: No tracks available');
      return;
    }
    
    // Don't allow playNext if already crossfading
    if (this.isCrossfading) {
      console.log('playNext: Already crossfading, skipping');
      return;
    }
    
    const oldIndex = this.currentTrackIndex;
    this.currentTrackIndex = (this.currentTrackIndex + 1) % tracks.length;
    
    console.log(`playNext: ${oldIndex} -> ${this.currentTrackIndex} (${tracks[this.currentTrackIndex].name})`);
    
    this.playTrack(tracks[this.currentTrackIndex], true);
  }
  
  setPhase(phase) {
    console.log(`setPhase called: ${this.currentPhase} -> ${phase}`);
    
    // Check if this is actually a phase change or initial load
    const isInitialLoad = this.currentTrackIndex === -1;
    const isPhaseChange = phase !== this.currentPhase;
    
    if (!isInitialLoad && !isPhaseChange) {
      console.log(`setPhase: Already in phase ${phase}, skipping`);
      return;
    }
    
    console.log(`setPhase: ${isInitialLoad ? 'INITIAL LOAD' : 'PHASE CHANGE'} to ${phase}`);
    
    this.currentPhase = phase;
    
    const tracks = this.tracks[phase];
    if (tracks && tracks.length > 0) {
      // Pick random track for phase2 transition, otherwise start at 0
      if (phase === 'phase2' && !isInitialLoad) {
        // Transitioning to phase2, pick random track
        this.currentTrackIndex = Math.floor(Math.random() * tracks.length);
        console.log(`setPhase: Phase 2 transition, random track ${this.currentTrackIndex}`);
      } else {
        // Initial load or returning to phase1/splash
        this.currentTrackIndex = 0;
        console.log(`setPhase: Starting at track 0`);
      }
      this.playTrack(tracks[this.currentTrackIndex], true);
    }
  }
  
  playHighScoreMusic() {
    // Play the high score music (hiscorebgm.mp3)
    console.log('Playing high score music');
    this.currentPhase = 'highscore';
    
    const highScoreTrack = this.tracks.highscore?.[0];
    if (highScoreTrack) {
      this.playTrack(highScoreTrack, true); // Loop the high score music
    }
  }
  
  setVolume(volume) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.currentGainNode) {
      this.currentGainNode.gain.value = this.masterVolume;
    }
  }
  
  stop() {
    if (this.currentTrack) {
      this.currentTrack.stop();
      this.currentTrack = null;
    }
    if (this.currentGainNode) {
      this.currentGainNode.gain.value = 0;
    }
  }
  
  pause() {
    if (this.audioContext && this.audioContext.state === 'running') {
      this.audioContext.suspend();
    }
  }
  
  resume() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }
}
