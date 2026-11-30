/**
 * MusicManager.js
 * Manages all music playback for Cask of Amontillado (52-track Douglas P. Stoothoff pure-instrumental catalogue)
 * Features:
 * - Phase 1 (22 tracks) & Phase 2 (28 tracks) shuffleable pure-instrumental BGMs
 * - Splash screen, cutscene, and high score music
 * - Music shuffle with 'M' key + skipToNextTrack() API
 * - Vorbis .ogg / .opus / .mp3 smart audio resolver (for lean polyitch -opus itch zips + local dev masters)
 * - Streaming service URL buttons (Spotify, Tidal, SoundCloud, Apple, Amazon) via F3-F7 or click
 * - Playbook-compliant Roman release numerals + readable Greek α/β/γ remaster glyphs + #catalogue serials
 * - Crossfade between tracks + deterministic track lock for captures
 */

export function resolveCaskAudioCandidates(filePath) {
  if (!filePath) return [];
  const base = filePath.replace(/\.(mp3|ogg|opus|wav)$/i, '');
  const isElectron = typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent || '');
  if (isElectron) {
    return [base + '.opus', base + '.ogg', filePath];
  }
  return [base + '.ogg', filePath];
}

if (typeof window !== 'undefined') {
  window.CaskAudioCandidates = resolveCaskAudioCandidates;
}

export class MusicManager {
  constructor() {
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
    this.currentTrackInfo = null;
    this.disableSkip = false; // Prevents M key during cutscene
    this.trackLocked = false;
    this.preferOgg = null; // Learned lazily on first fetch

    // Music track definitions (52 tracks total — 100% Douglas P. Stoothoff pure instrumentals)
    this.tracks = {
      splash: [
        {
          name: "Fortunato's Hope",
          file: 'music/titlebgm.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Milostivъ / Milostivŭ',
          catalogue: '1100',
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
          catalogue: '0946',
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
          catalogue: '0917',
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
          catalogue: '0615',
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
          catalogue: '0851',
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
          catalogue: '0674',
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
          catalogue: '0907',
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
          catalogue: '0809',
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
          catalogue: '0835',
          release: '265',
          urls: {
            spotify: 'https://open.spotify.com/track/4DAqeNmYeorPqNWRNG4Jv5',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/given-the-stigma-of-sociopathy',
            tidal: 'http://www.tidal.com/track/352464976',
            amazon: 'https://www.amazon.com/dp/B0CYP4YQBS?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/given-the-stigma-of-sociopathy/1737146940?i=1737146950&app=music&ls=1'
          }
        },
        {
          name: "Oubliette Echoes Of The Twenty-Two",
          file: "music/bgm1-09.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Směrěnъ",
          catalogue: "1038",
          release: "468",
          urls: {
            spotify: "https://open.spotify.com/track/6UoXqKc8SKaxFP6sTbaRyE",
            soundcloud: "https://soundcloud.com/doug-stoothoff/oubliette-echoes-of-the-twenty-two",
            tidal: "http://www.tidal.com/track/464694600",
            amazon: "https://www.amazon.com/dp/B0FRXJBX7T?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/oubliette-echoes-of-the-twenty-two/1841255276?i=1841255277&app=music&ls=1"
          }
        },
        {
          name: "Wine-Dark Sea",
          file: "music/bgm1-10.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Milostivъ / Milostivŭ",
          catalogue: "1099",
          release: "530",
          urls: {
            spotify: "https://open.spotify.com/track/00lg0x7z1Cb7Fx2KcOljtS",
            soundcloud: "https://soundcloud.com/doug-stoothoff/wine-dark-sea",
            tidal: "http://www.tidal.com/track/495685161",
            amazon: "https://www.amazon.com/dp/B0GL9N7QVD?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/wine-dark-sea/1876764528?i=1876764750&app=music&ls=1"
          }
        },
        {
          name: "Dwarvenhome Buddy Castle",
          file: "music/bgm1-11.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Kantakainen",
          catalogue: "1114",
          release: "545",
          urls: {
            spotify: "https://open.spotify.com/track/4rUrtUohLjq7Licl2iuWPA",
            soundcloud: "https://soundcloud.com/doug-stoothoff/dwarvenhome-buddy-castle",
            tidal: "http://www.tidal.com/track/508282024",
            amazon: "https://music.amazon.com/tracks/B0GT2PQT61/?ref=dm_ff_amazonmusic_3p",
            apple: "https://geo.music.apple.com/us/album/dwarvenhome-buddy-castle/1886458120?i=1886458132&app=music&ls=1"
          }
        },
        {
          name: "Liminal Apricity Weave",
          file: "music/bgm1-12.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Minë",
          catalogue: "1116",
          release: "547",
          urls: {
            spotify: "https://open.spotify.com/track/21zMrSLx0dpnHGZqJxjPwb",
            soundcloud: "https://soundcloud.com/doug-stoothoff/liminal-apricity-weave",
            tidal: "http://www.tidal.com/track/509283581",
            amazon: "https://music.amazon.com/tracks/B0GTK6QFJC/?ref=dm_ff_amazonmusic_3p",
            apple: "https://geo.music.apple.com/us/album/liminal-apricity-weave/1887148346?i=1887148347&app=music&ls=1"
          }
        },
        {
          name: "The Jade Server Is Dreaming",
          file: "music/bgm1-13.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Kantakainen",
          catalogue: "1108",
          release: "539",
          urls: {
            spotify: "https://open.spotify.com/track/3qkhyS2lJjYQ0Qp6Cea6Lt",
            soundcloud: "https://soundcloud.com/doug-stoothoff/the-jade-server-is-dreaming-v3",
            tidal: "http://www.tidal.com/track/508282018",
            amazon: "https://www.amazon.com/dp/B0GT2C2L6J?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/the-jade-server-is-dreaming-v3/1881160678?i=1881160679&app=music&ls=1"
          }
        },
        {
          name: "Prorogation Of The Crow Parliament",
          file: "music/bgm1-14.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Drьzъkъ / Drŭzŭkŭ",
          catalogue: "1065",
          release: "495",
          urls: {
            spotify: "https://open.spotify.com/track/5o098r8EwonRiGJqjh40C4",
            soundcloud: "https://soundcloud.com/doug-stoothoff/prorogation-of-the-crow-parliament",
            tidal: "http://www.tidal.com/track/474499908",
            amazon: "https://www.amazon.com/dp/B0G2GK4DNG?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/prorogation-of-the-crow-parliament/1854631968?i=1854631984&app=music&ls=1"
          }
        },
        {
          name: "Vladyčьstva Nevidęštaa 01 (Nevidęštu)",
          file: "music/bgm1-15.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Cělъ / Chelovek",
          catalogue: "1067",
          release: "497",
          urls: {
            spotify: "https://open.spotify.com/track/1rHQTaEoD70U7EYV2DEuN1",
            soundcloud: "https://soundcloud.com/doug-stoothoff/vladycstva-nevidestaa-01-nevidestu",
            tidal: "http://www.tidal.com/track/476230490",
            amazon: "https://www.amazon.com/dp/B0G3P3TRZT?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/vlady%C4%8D%D1%8Cstva-nevid%C4%99%C5%A1taa-01-nevid%C4%99%C5%A1tu/1856191985?i=1856191986&app=music&ls=1"
          }
        },
        {
          name: "Age & Treachery 01 — Knots Of Deceit",
          file: "music/bgm1-16.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Směrěnъ",
          catalogue: "1029",
          release: "459",
          urls: {
            spotify: "https://open.spotify.com/track/3BbtduVdsv3tUEXLniUBHD",
            soundcloud: "https://soundcloud.com/doug-stoothoff/age-treachery-knots-of-deceit",
            tidal: "http://www.tidal.com/track/459072595",
            amazon: "https://www.amazon.com/dp/B0FQ3WH2HB?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/age-treachery-knots-of-deceit/1838481228?i=1838481229&app=music&ls=1"
          }
        },
        {
          name: "Age & Treachery 03 — Footprints In The Fog",
          file: "music/bgm1-17.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Směrěnъ",
          catalogue: "1031",
          release: "461",
          urls: {
            spotify: "https://open.spotify.com/track/4MsxUIOn0yx8jxzzRg5Gev",
            soundcloud: "https://soundcloud.com/doug-stoothoff/age-treachery-footprints-in-the-fog",
            tidal: "http://www.tidal.com/track/459119992",
            amazon: "https://www.amazon.com/dp/B0FQ3WGZ83?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/age-treachery-footprints-in-the-fog/1838590666?i=1838590669&app=music&ls=1"
          }
        },
        {
          name: "Age & Treachery 04 — Back From The Brine",
          file: "music/bgm1-18.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Směrěnъ",
          catalogue: "1032",
          release: "462",
          urls: {
            spotify: "https://open.spotify.com/track/7g45Py6iVSMMQjhsmRWuYc",
            soundcloud: "https://soundcloud.com/doug-stoothoff/age-treachery-back-from-the-brine",
            tidal: "http://www.tidal.com/track/464694594",
            amazon: "https://www.amazon.com/dp/B0FQ3Y662S?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/age-treachery-back-from-the-brine/1838590666?i=1838590670&app=music&ls=1"
          }
        },
        {
          name: "Helluin's Abyss",
          file: "music/bgm1-19.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Naděžnъ",
          catalogue: "1042",
          release: "472",
          urls: {
            spotify: "https://open.spotify.com/track/3P6Idrf4rTxhxeJd2Wpeka",
            soundcloud: "https://soundcloud.com/doug-stoothoff/helluins-abyss",
            tidal: "http://www.tidal.com/track/464816118",
            amazon: "https://www.amazon.com/dp/B0FTV4X4PV?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/helluins-abyss/1849223437?i=1849223438&app=music&ls=1"
          }
        },
        {
          name: "Jökulhlaup Whisper at the Basalt Brink",
          file: "music/bgm1-20.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Mъdrъ / Mudru",
          catalogue: "1014",
          release: "444",
          urls: {
            spotify: "https://open.spotify.com/track/6Bi1z16LxMNjOXjPpJ1WVw",
            soundcloud: "https://soundcloud.com/doug-stoothoff/jokulhlaup-whisper-at-the-basalt-brink-submission-for-weekly-note-composing-jam-29-hosted-by-emscottish-for-itchio-august-2025",
            tidal: "http://www.tidal.com/track/457552307",
            amazon: "https://www.amazon.com/dp/B0FPCZ8PSN?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/j%C3%B6kulhlaup-whisper-at-the-basalt-brink-submission-for/1837115483?i=1837115491&app=music&ls=1"
          }
        },
        {
          name: "Hell's Bells",
          file: "music/bgm1-21.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Mъdrъ / Mudru",
          catalogue: "1015",
          release: "445",
          urls: {
            spotify: "https://open.spotify.com/track/5fInoowRO6jJbGDASh2YOg",
            soundcloud: "https://soundcloud.com/doug-stoothoff/exedexes1-hells-bells",
            tidal: "http://www.tidal.com/track/457552308",
            amazon: "https://www.amazon.com/dp/B0FMXXJGPJ?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/hells-bells-submission-for-tiny-music-jam-hosted-by/1834225977?i=1834225980&app=music&ls=1"
          }
        },
        {
          name: "A Shiny Non-Euclidean Sarabande",
          file: "music/bgm1-22.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Blagъ / Blagu",
          catalogue: "1009",
          release: "439",
          urls: {
            spotify: "https://open.spotify.com/track/5WbKFK1rO5wlJ6mMi1mvhY",
            soundcloud: "https://soundcloud.com/doug-stoothoff/a-shiny-non-euclidean-sarabande",
            tidal: "http://www.tidal.com/track/450622155",
            amazon: "https://www.amazon.com/dp/B0FK4PZHJH?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/a-shiny-non-euclidean-sarabande-submission-for/1829552156?i=1829552158&app=music&ls=1"
          }
        }
      ],

      cutscene: [
        {
          name: 'The Turn Of The Screw',
          file: 'music/turnscrewbgm.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Milostivъ / Milostivŭ',
          catalogue: '1101',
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
          catalogue: '0846',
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
          catalogue: '0833',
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
          catalogue: '0792',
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
          catalogue: '0794',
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
          catalogue: '0799',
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
          catalogue: '0585',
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
          catalogue: '0812',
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
          catalogue: '1082',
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
          catalogue: '1102',
          release: '533',
          urls: {
            spotify: 'https://open.spotify.com/track/55SKxCCPpOPLcL0a7k21he',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/neuralink-torpedo-pigeon',
            tidal: '',
            amazon: 'https://www.amazon.com/dp/B0GM7KG22C?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/neuralink-torpedo-pigeon/1886458120?i=1886458121&app=music&ls=1'
          }
        },
        {
          name: 'Flow State Ramble',
          file: 'music/bgm2-10.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'TreDeka',
          catalogue: '0779',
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
          name: 'The Turn Of The Screw',
          file: 'music/turnscrewbgm.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'Milostivъ / Milostivŭ',
          catalogue: '1101',
          release: '532',
          urls: {
            spotify: '',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/the-turn-of-the-screw',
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
          catalogue: '0844',
          release: '274',
          urls: {
            spotify: 'https://open.spotify.com/track/3LElgOK62Qp6zGrqH6Sjbp',
            soundcloud: 'https://soundcloud.com/doug-stoothoff/scaling-up-in-meatspace',
            tidal: 'http://www.tidal.com/track/354557593',
            amazon: 'https://www.amazon.com/dp/B0CZ7LMR1F?linkCode=osi&th=1&psc=1',
            apple: 'https://geo.music.apple.com/us/album/scaling-up-in-meatspace/1738281783?i=1738281784&app=music&ls=1'
          }
        },
        {
          name: "Hamiltonian",
          file: "music/bgm2-13.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Atta",
          catalogue: "1137",
          release: "568",
          urls: {
            spotify: "https://open.spotify.com/track/6NPfXUqTNr4U2QNkWgT4il",
            soundcloud: "https://soundcloud.com/doug-stoothoff/hamiltonian",
            tidal: "http://www.tidal.com/track/524832471",
            amazon: "https://www.amazon.com/dp/B0H1V4SMFJ?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/hamiltonian/6769605147?i=6769605148&app=music&ls=1"
          }
        },
        {
          name: "Entropic Allegro (Xuberance 6)",
          file: "music/bgm2-14.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Atta",
          catalogue: "1139",
          release: "",
          urls: {
            spotify: "",
            soundcloud: "https://soundcloud.com/doug-stoothoff/entropic-allegro",
            tidal: "",
            amazon: "",
            apple: ""
          }
        },
        {
          name: "Tailrace Medley",
          file: "music/bgm2-15.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Atta",
          catalogue: "1141",
          release: "",
          urls: {
            spotify: "",
            soundcloud: "https://soundcloud.com/doug-stoothoff/tailrace-medley",
            tidal: "",
            amazon: "",
            apple: ""
          }
        },
        {
          name: "Crab Priest Of The Microwave Horizon",
          file: "music/bgm2-16.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Atta",
          catalogue: "1144",
          release: "",
          urls: {
            spotify: "",
            soundcloud: "https://soundcloud.com/doug-stoothoff/crab-priest-of-the-microwave-horizon",
            tidal: "",
            amazon: "",
            apple: ""
          }
        },
        {
          name: "Lab-Born Vengeance",
          file: "music/bgm2-17.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Kantakainen",
          catalogue: "1112",
          release: "543",
          urls: {
            spotify: "https://open.spotify.com/track/78KUxMpsn2tdsMVk3UUf5A",
            soundcloud: "https://soundcloud.com/doug-stoothoff/lab-born-vengeance",
            tidal: "http://www.tidal.com/track/508282022",
            amazon: "https://music.amazon.com/tracks/B0GRTQ7NZ7/?ref=dm_ff_amazonmusic_3p",
            apple: "https://geo.music.apple.com/us/album/lab-born-vengeance/1883628601?i=1883628602&app=music&ls=1"
          }
        },
        {
          name: "Five Hands' Aisholm Guildhouse",
          file: "music/bgm2-18.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Kantakainen",
          catalogue: "1107",
          release: "538",
          urls: {
            spotify: "https://open.spotify.com/track/7ief2jrzE8B5bIYHTbnLNl",
            soundcloud: "https://soundcloud.com/doug-stoothoff/five-hands-aisholm-guildhouse",
            tidal: "http://www.tidal.com/track/508282025",
            amazon: "https://www.amazon.com/dp/B0GSM61VPL?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/five-hands-aisholm-guildhouse/1886458120?i=1886458133&app=music&ls=1"
          }
        },
        {
          name: "Mermaid With Elk",
          file: "music/bgm2-19.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Kantakainen",
          catalogue: "1103",
          release: "534",
          urls: {
            spotify: "https://open.spotify.com/track/0OMAiIgGbmiUIoJznYLL1e",
            soundcloud: "https://soundcloud.com/doug-stoothoff/mermaid-with-elk",
            tidal: "http://www.tidal.com/track/499313521",
            amazon: "https://music.amazon.com/tracks/B0GT2BFMSF/?ref=dm_ff_amazonmusic_3p",
            apple: "https://geo.music.apple.com/us/album/mermaid-with-elk/1886458120?i=1886458122&app=music&ls=1"
          }
        },
        {
          name: "Mirror Fall OST 06 — Stratospheric Starkness",
          file: "music/bgm2-20.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Milostivъ / Milostivŭ",
          catalogue: "1091",
          release: "522",
          urls: {
            spotify: "https://open.spotify.com/track/1JQdKr52lmtlDBDWjwnMPt",
            soundcloud: "https://soundcloud.com/doug-stoothoff/mirror-fall-ost-06-stratospheric-starkness",
            tidal: "http://www.tidal.com/track/492594992",
            amazon: "https://music.amazon.com/tracks/B0GK17XN51/?ref=dm_ff_amazonmusic_3p",
            apple: "https://geo.music.apple.com/us/album/mirror-fall-official-original-soundtrack-06-stratospheric/1871886173?i=1871886174&app=music&ls=1"
          }
        },
        {
          name: "Mirror Fall OST 04 — Procession Of The Luminaries",
          file: "music/bgm2-21.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Milostivъ / Milostivŭ",
          catalogue: "1089",
          release: "520",
          urls: {
            spotify: "https://open.spotify.com/track/3So9yqTyhftNXjTxUQM2Dz",
            soundcloud: "https://soundcloud.com/doug-stoothoff/mirror-fall-ost-04-procession-of-the-luminaries",
            tidal: "http://www.tidal.com/track/492595000",
            amazon: "https://music.amazon.com/tracks/B0GJZYDPZJ/?ref=dm_ff_amazonmusic_3p",
            apple: "https://geo.music.apple.com/us/album/mirror-fall-official-original-soundtrack-04-procession/1871886164?i=1871886165&app=music&ls=1"
          }
        },
        {
          name: "Mirror Fall OST 03 — Fanfare Of Plummet",
          file: "music/bgm2-22.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Milostivъ / Milostivŭ",
          catalogue: "1088",
          release: "519",
          urls: {
            spotify: "https://open.spotify.com/track/6FRN1tEKjKvjpssXUhFjRN",
            soundcloud: "https://soundcloud.com/doug-stoothoff/mirror-fall-ost-03-fanfare-of-plummet",
            tidal: "http://www.tidal.com/track/492595002",
            amazon: "https://www.amazon.com/dp/B0GJNFCZY3?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/mirror-fall-official-original-soundtrack-03-fanfare/1876764528?i=1876764532&app=music&ls=1"
          }
        },
        {
          name: "Mirror Fall OST 02 — Getting Spicy",
          file: "music/bgm2-23.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Milostivъ / Milostivŭ",
          catalogue: "1087",
          release: "518",
          urls: {
            spotify: "https://open.spotify.com/track/2ephNSrtKcqaWaXwZldZFz",
            soundcloud: "https://soundcloud.com/doug-stoothoff/mirror-fall-ost-02-getting-spicy",
            tidal: "http://www.tidal.com/track/493489338",
            amazon: "https://www.amazon.com/dp/B0GJN8X134?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/mirror-fall-official-original-soundtrack-02-getting-spicy/1876764528?i=1876764531&app=music&ls=1"
          }
        },
        {
          name: "Disconnect",
          file: "music/bgm2-24.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Cělъ / Chelovek",
          catalogue: "1077",
          release: "507",
          urls: {
            spotify: "https://open.spotify.com/track/5ZFXueennBHQFwbUTCyfHD",
            soundcloud: "https://soundcloud.com/doug-stoothoff/disconnect",
            tidal: "http://www.tidal.com/track/484126238",
            amazon: "https://www.amazon.com/dp/B0GBGNXZCZ?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/disconnect/1863513041?i=1863513056&app=music&ls=1"
          }
        },
        {
          name: "Perseverance 1",
          file: "music/bgm2-25.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Cělъ / Chelovek",
          catalogue: "1076",
          release: "506",
          urls: {
            spotify: "https://open.spotify.com/track/2vgZMbAQPU1nXYmqdAGugo",
            soundcloud: "https://soundcloud.com/doug-stoothoff/perseverance-1",
            tidal: "http://www.tidal.com/track/482895228",
            amazon: "https://www.amazon.com/dp/B0G8DDS5ZQ?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/perseverance-1/1863513041?i=1863513050&app=music&ls=1"
          }
        },
        {
          name: "Vladyčьstva Nevidęštaa 02 (Prědělъ Sъvězdьnъ)",
          file: "music/bgm2-26.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Cělъ / Chelovek",
          catalogue: "1068",
          release: "498",
          urls: {
            spotify: "https://open.spotify.com/track/2Oc0aHRR5PFAugLiIV9YnZ",
            soundcloud: "https://soundcloud.com/doug-stoothoff/vladycstva-nevidestaa-02-predel-svezdn",
            tidal: "http://www.tidal.com/track/476230491",
            amazon: "https://www.amazon.com/dp/B0G3P7S6QQ?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/vlady%C4%8D%D1%8Cstva-nevid%C4%99%C5%A1taa-02-pr%C4%9Bd%C4%9Bl%D1%8A-s%D1%8Av%C4%9Bzd%D1%8Cn%D1%8A/1856104001?i=1856104002&app=music&ls=1"
          }
        },
        {
          name: "Vladyčьstva Nevidęštaa 03 (Kъnězьstvo Věčьnoe)",
          file: "music/bgm2-27.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Cělъ / Chelovek",
          catalogue: "1069",
          release: "499",
          urls: {
            spotify: "https://open.spotify.com/track/1g8xFgJZwtkOyjs703bgUV",
            soundcloud: "https://soundcloud.com/doug-stoothoff/vladycstva-nevidestaa-03-knezstvo-vecnoe",
            tidal: "http://www.tidal.com/track/476230492",
            amazon: "https://www.amazon.com/dp/B0G3P6SN7C?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/vlady%C4%8D%D1%8Cstva-nevid%C4%99%C5%A1taa-03-k%D1%8An%C4%9Bz%D1%8Cstvo-v%C4%9B%C4%8D%D1%8Cnoe/1856191740?i=1856191741&app=music&ls=1"
          }
        },
        {
          name: "Zenith Of The Celestial Clockwork",
          file: "music/bgm2-28.mp3",
          artist: "Douglas P. Stoothoff",
          album: "Naděžnъ",
          catalogue: "1051",
          release: "481",
          urls: {
            spotify: "https://open.spotify.com/track/7LugTJymqX0XWrOCwpQjoe",
            soundcloud: "https://soundcloud.com/doug-stoothoff/zenith-of-the-celestial-clockwork",
            tidal: "http://www.tidal.com/track/469275473",
            amazon: "https://www.amazon.com/dp/B0FX1MWVT2?linkCode=osi&th=1&psc=1",
            apple: "https://geo.music.apple.com/us/album/smells-like-terran-spirit-iii-zenith-of-the/1848194427?i=1848194431&app=music&ls=1"
          }
        }
      ],

      highscore: [
        {
          name: 'Biáng',
          file: 'music/hiscorebgm.mp3',
          artist: 'Douglas P. Stoothoff',
          album: 'ŠinEšrā',
          catalogue: '0908',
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

    if (typeof window !== 'undefined') {
      window.MUSIC_DATABASE = this.tracks;
    }

    this.initializeAudioContext();
    this.createMusicUI();
    this.setupKeyboardControls();
  }

  initializeAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (error) {
      console.error('Failed to initialize AudioContext:', error);
      this.isEnabled = false;
    }
  }

  createMusicUI() {
    const fontLink = document.createElement('link');
    fontLink.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Noto+Music&display=swap';
    fontLink.rel = 'stylesheet';
    document.head.appendChild(fontLink);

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
      <span id="track-slot-badge" style="color: #888; font-size: 8px;"></span>
      <span style="font-family: 'Noto Music', sans-serif; font-size: 16px; color: #ff00ff; animation: bob2 1.5s ease-in-out infinite;">♪</span>
    `;

    const row2 = document.createElement('div');
    row2.style.cssText = `
      text-align: center;
      font-size: 8px;
      color: #888;
      margin-bottom: 4px;
      line-height: 12px;
    `;
    row2.innerHTML = `<span>by Douglas P. Stoothoff &nbsp;•&nbsp; [M] Shuffle (52 tracks)</span>`;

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

    const fKeys = ['F3', 'F4', 'F5', 'F6', 'F7'];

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
        cursor: pointer;
        transition: all 0.2s;
        font-weight: normal;
        opacity: 0.8;
        min-width: 70px;
        text-align: center;
        pointer-events: auto;
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openStreamingService(service.name.toLowerCase());
      });
      row4.appendChild(btn);
      this[`btn${service.name}`] = btn;
    });

    this.streamingKeyHandler = (e) => {
      const fKeyIndex = fKeys.indexOf(e.key);
      if (fKeyIndex !== -1 && fKeyIndex < services.length) {
        e.preventDefault();
        const service = services[fKeyIndex];
        this.openStreamingService(service.name.toLowerCase());
      }
    };
    window.addEventListener('keydown', this.streamingKeyHandler);

    const style = document.createElement('style');
    style.textContent = `
      @keyframes bob1 {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-4px); }
      }
      @keyframes bob2 {
        0%, 100% { transform: translateY(-2px); }
        50% { transform: translateY(-6px); }
      }
      .remaster-greek {
        font-family: 'Segoe UI Symbol', 'Cambria Math', 'DejaVu Sans', 'Noto Sans Symbols 2', serif;
        font-size: 1.35em;
        line-height: 1;
        vertical-align: -0.06em;
        margin-left: 0.28em;
        font-weight: 600;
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
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key && e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.altKey) {
        if (this.disableSkip) {
          console.log('Music skip disabled during cutscene');
          return;
        }
        this.shuffleMusic();
      }
    });
  }

  async loadTrack(trackInfo) {
    if (!this.audioContext || !this.isEnabled) return null;

    const candidates = resolveCaskAudioCandidates(trackInfo.file);
    // If we already know .ogg isn't present in this tree, try master first
    const ordered = this.preferOgg === false
      ? [...candidates.filter(c => !c.endsWith('.ogg')), ...candidates.filter(c => c.endsWith('.ogg'))]
      : candidates;

    for (const url of ordered) {
      try {
        const response = await fetch(url);
        if (!response.ok) {
          if (url.endsWith('.ogg') && this.preferOgg === null) this.preferOgg = false;
          continue;
        }
        if (url.endsWith('.ogg')) this.preferOgg = true;
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
        return audioBuffer;
      } catch (err) {
        // Try next candidate
      }
    }
    console.warn(`Failed to load any audio candidate for ${trackInfo.file}`);
    return null;
  }

  async playTrack(trackInfo, fadeIn = false) {
    this.currentTrackInfo = trackInfo;
    this.updateNowPlaying(trackInfo);

    if (!this.audioContext || !this.isEnabled) return;

    if (this.audioContext.state === 'suspended') {
      try { await this.audioContext.resume(); } catch {}
    }

    const audioBuffer = await this.loadTrack(trackInfo);
    if (!audioBuffer) return;

    if (this.isCrossfading) return;

    const source = this.audioContext.createBufferSource();
    const gainNode = this.audioContext.createGain();

    source.buffer = audioBuffer;
    source.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    source.onended = () => {
      if (this.currentTrack === source && !this.isCrossfading) {
        if (this.trackLocked) {
          this.playTrack(trackInfo, false);
        } else {
          this.playNext();
        }
      }
    };

    gainNode.gain.value = fadeIn ? 0 : this.masterVolume;

    if (this.currentTrack && this.currentGainNode) {
      this.crossfade(source, gainNode);
    } else {
      source.start(0);
      this.currentTrack = source;
      this.currentGainNode = gainNode;
      if (fadeIn) {
        gainNode.gain.linearRampToValueAtTime(this.masterVolume, this.audioContext.currentTime + 2);
      }
    }
  }

  crossfade(newSource, newGainNode) {
    this.isCrossfading = true;
    const fadeTime = 1.6;
    const now = this.audioContext.currentTime;
    const oldTrack = this.currentTrack;
    const oldGainNode = this.currentGainNode;

    if (oldGainNode) {
      oldGainNode.gain.linearRampToValueAtTime(0, now + fadeTime);
    }

    newGainNode.gain.value = 0;
    newGainNode.gain.linearRampToValueAtTime(this.masterVolume, now + fadeTime);

    this.currentTrack = newSource;
    this.currentGainNode = newGainNode;
    newSource.start(0);

    setTimeout(() => {
      if (oldTrack) {
        try { oldTrack.stop(); } catch {}
      }
      this.isCrossfading = false;
    }, fadeTime * 1000 + 100);
  }

  updateNowPlaying(trackInfo) {
    const trackNameDisplay = document.getElementById('track-name-display');
    const trackSlotBadge = document.getElementById('track-slot-badge');
    const releaseNumber = document.getElementById('release-number');
    const albumName = document.getElementById('album-name');

    if (trackNameDisplay) trackNameDisplay.textContent = trackInfo.name;
    if (trackSlotBadge) {
      const list = this.tracks[this.currentPhase] || [];
      const idx = Math.max(0, this.currentTrackIndex);
      trackSlotBadge.textContent = list.length > 1 ? `(${idx + 1}/${list.length})` : '';
    }
    if (releaseNumber) {
      const rel = (trackInfo.release || '').trim();
      const cat = (trackInfo.catalogue || '').trim();
      if (rel) {
        releaseNumber.innerHTML = this.formatReleaseHtml(rel, cat);
      } else if (cat) {
        releaseNumber.textContent = `#${cat}`;
      } else {
        releaseNumber.textContent = '---';
      }
    }
    if (albumName) albumName.textContent = trackInfo.album || '---';

    const services = ['Spotify', 'SoundCloud', 'Tidal', 'Amazon', 'Apple'];
    services.forEach(service => {
      const btn = this[`btn${service}`];
      if (btn) {
        const serviceLower = service.toLowerCase();
        const hasUrl = trackInfo.urls && trackInfo.urls[serviceLower] && trackInfo.urls[serviceLower].trim() !== '';
        if (!hasUrl) {
          btn.style.opacity = '0.3';
          btn.style.cursor = 'not-allowed';
          btn.disabled = true;
        } else {
          btn.style.opacity = '0.9';
          btn.style.cursor = 'pointer';
          btn.disabled = false;
        }
      }
    });
  }

  formatReleaseHtml(relStr, catStr) {
    const m = /^(\d+)([ABC])?$/i.exec(relStr);
    if (!m) return relStr;
    const roman = this.toRomanNumeral(m[1]);
    const suf = (m[2] || '').toUpperCase();
    const greekMap = { A: ['α', 'Alpha remaster'], B: ['β', 'Beta remaster'], C: ['γ', 'Gamma remaster'] };
    const catPrefix = catStr ? `<span style="color:#88aacc;margin-right:5px;">#${catStr}</span>` : '';
    if (suf && greekMap[suf]) {
      const [g, title] = greekMap[suf];
      return `${catPrefix}[${roman}]<span class="remaster-greek" title="${title}">${g}</span>`;
    }
    return `${catPrefix}[${roman}]`;
  }

  toRomanNumeral(str) {
    const s = String(str || '').trim();
    const alphaSuffix = s.match(/[A-Za-z]+$/);
    const numPart = s.replace(/[A-Za-z]+$/, '');
    if (!numPart) return s;

    const num = parseInt(numPart, 10);
    if (isNaN(num) || num <= 0) return s;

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

    if (alphaSuffix) {
      const suf = alphaSuffix[0].toUpperCase();
      const greek = { A: 'α', B: 'β', C: 'γ' }[suf] || suf;
      return result + greek;
    }
    return result;
  }

  openStreamingService(service) {
    const tracks = this.tracks[this.currentPhase];
    if (!tracks || tracks.length === 0) return;

    if (this.currentTrackIndex < 0) this.currentTrackIndex = 0;
    if (this.currentTrackIndex >= tracks.length) this.currentTrackIndex = 0;

    const currentTrack = tracks[this.currentTrackIndex];
    const url = currentTrack.urls[service];

    if (url && url.trim() !== '') {
      window.open(url, '_blank');
    } else {
      this.showUrlNotAvailableMessage(currentTrack.name);
    }
  }

  showUrlNotAvailableMessage(trackName) {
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
    notification.textContent = `STREAMING URL NOT YET PUBLISHED FOR "${trackName}"`;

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
    setTimeout(() => {
      if (notification.parentNode) document.body.removeChild(notification);
    }, 3000);
  }

  // Deterministic track lock for automated captures
  setTrackLock(phase, index = 0) {
    this.trackLocked = true;
    const tracks = this.tracks[phase];
    if (tracks && tracks.length > 0) {
      this.currentPhase = phase;
      this.currentTrackIndex = Math.max(0, Math.min(tracks.length - 1, index));
      this.playTrack(tracks[this.currentTrackIndex], false);
    }
  }

  clearTrackLock() {
    this.trackLocked = false;
  }

  // Alias called by Phase2System.js ('M' key handler)
  skipToNextTrack() {
    if (this.disableSkip) return;
    this.shuffleMusic();
  }

  shuffleMusic() {
    const tracks = this.tracks[this.currentPhase];
    if (!tracks || tracks.length === 0 || this.isCrossfading) return;

    let newIndex;
    do {
      newIndex = Math.floor(Math.random() * tracks.length);
    } while (newIndex === this.currentTrackIndex && tracks.length > 1);

    this.currentTrackIndex = newIndex;
    this.playTrack(tracks[newIndex], true);
  }

  playNext() {
    const tracks = this.tracks[this.currentPhase];
    if (!tracks || tracks.length === 0 || this.isCrossfading) return;

    this.currentTrackIndex = (this.currentTrackIndex + 1) % tracks.length;
    this.playTrack(tracks[this.currentTrackIndex], true);
  }

  setPhase(phase) {
    const isInitialLoad = this.currentTrackIndex === -1;
    const isPhaseChange = phase !== this.currentPhase;
    if (!isInitialLoad && !isPhaseChange) return;

    this.currentPhase = phase;
    const tracks = this.tracks[phase];
    if (tracks && tracks.length > 0) {
      if ((phase === 'phase1' || phase === 'phase2') && !isInitialLoad && !this.trackLocked) {
        this.currentTrackIndex = Math.floor(Math.random() * tracks.length);
      } else {
        this.currentTrackIndex = 0;
      }
      this.playTrack(tracks[this.currentTrackIndex], true);
    }
  }

  playHighScoreMusic() {
    this.currentPhase = 'highscore';
    this.currentTrackIndex = 0;
    const highScoreTrack = this.tracks.highscore?.[0];
    if (highScoreTrack) {
      this.playTrack(highScoreTrack, true);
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
      try { this.currentTrack.stop(); } catch {}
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

  getTrackCount() {
    return Object.values(this.tracks).reduce((s, list) => s + list.length, 0);
  }
}
