import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

/* ------------------------------------------------------------------ */
/* CONFIG                                                              */
/* ------------------------------------------------------------------ */

const TEXT_KEY = 'readease-handwriting-text'
const SETTINGS_KEY = 'readease-handwriting-settings'

// Handwriting recognition service. Everything that talks to it lives in
// recognize() below, so you can point this at your own backend if you prefer.
const RECOGNIZE_URL =
  'https://inputtools.google.com/request?ime=handwriting&app=mobilesearch&cs=1&oe=UTF-8'

const TTS = typeof window !== 'undefined' && 'speechSynthesis' in window

const FONTS = {
  verdana: { label: 'Verdana', css: 'Verdana, Geneva, sans-serif' },
  arial: { label: 'Arial', css: 'Arial, Helvetica, sans-serif' },
  lexend: {
    label: 'Lexend',
    css: "'Lexend', Verdana, sans-serif",
    google: 'Lexend:wght@400;500;600',
  },
  atkinson: {
    label: 'Atkinson Hyperlegible',
    css: "'Atkinson Hyperlegible', Verdana, sans-serif",
    google: 'Atkinson+Hyperlegible:wght@400;700',
  },
  comic: { label: 'Comic Sans', css: "'Comic Sans MS', 'Comic Neue', cursive" },
}

const PAPERS = {
  cream: { label: 'Cream', bg: '#fbf6e9', text: '#1f2933' },
  white: { label: 'White', bg: '#ffffff', text: '#1f2933' },
  blue: { label: 'Pale blue', bg: '#e6f0fa', text: '#1b2a3a' },
  green: { label: 'Pale green', bg: '#e5f3e8', text: '#1d2b22' },
  yellow: { label: 'Pale yellow', bg: '#fff7bf', text: '#2b2a1a' },
  peach: { label: 'Peach', bg: '#fde8dc', text: '#33231b' },
}

const INKS = {
  black: { label: 'Black', color: '#1f2933' },
  blue: { label: 'Blue', color: '#1d4ed8' },
  red: { label: 'Red', color: '#b91c1c' },
}

const DEFAULT_SETTINGS = {
  // handwriting board
  consent: false,
  rows: 4,
  rowHeight: 110,
  penWidth: 4,
  ink: 'black',
  ruled: true,
  autoConvert: true,
  convertDelay: 1.6,
  autoCapital: true,
  paper: 'cream',

  // text display
  font: 'verdana',
  size: 26,
  lineHeight: 1.9,
  letterSpacing: 0.04,
  wordSpacing: 0.12,

  // writing help
  writingHelp: true,
  lookAlikes: true,
  allLookAlikes: false,

  // speech
  speechRate: 0.9,
  voiceURI: '',
}

/* ------------------------------------------------------------------ */
/* WRITING-HELP DATA                                                   */
/* ------------------------------------------------------------------ */

// "wrong>right" pairs, separated by semicolons
const MISSPELLINGS = Object.fromEntries(
  `teh>the;hte>the;adn>and;taht>that;thier>their;theier>their;thair>their;wich>which;
whcih>which;wiht>with;thay>they;becuase>because;becasue>because;becouse>because;
beacuse>because;recieve>receive;beleive>believe;belive>believe;freind>friend;frend>friend;
freinds>friends;frends>friends;wierd>weird;definately>definitely;definitly>definitely;
seperate>separate;occured>occurred;untill>until;tommorow>tomorrow;tomorow>tomorrow;
alot>a lot;thankyou>thank you;infact>in fact;aswell>as well;atleast>at least;
eachother>each other;begining>beginning;writting>writing;wrting>writing;writen>written;
comming>coming;runing>running;geting>getting;stoped>stopped;diffrent>different;
diferent>different;differant>different;intresting>interesting;intrest>interest;
necesary>necessary;neccessary>necessary;adress>address;basicly>basically;buisness>business;
bussiness>business;calender>calendar;completly>completely;enviroment>environment;
experiance>experience;familar>familiar;finaly>finally;foriegn>foreign;goverment>government;
happend>happened;hapened>happened;heigth>height;hieght>height;immediatly>immediately;
independant>independent;knowlege>knowledge;libary>library;noticable>noticeable;
ocasion>occasion;occassion>occasion;peice>piece;prefered>preferred;probly>probably;
probaly>probably;realy>really;recomend>recommend;reccomend>recommend;remeber>remember;
rember>remember;rythm>rhythm;sentance>sentence;similer>similar;speach>speech;
succesful>successful;sucessful>successful;suprise>surprise;surprize>surprise;
truely>truly;unfortunatly>unfortunately;usualy>usually;wellcome>welcome;peple>people;
poeple>people;pepole>people;wimen>women;scool>school;skool>school;thoght>thought;
thougt>thought;thort>thought;brougt>brought;enuff>enough;enogh>enough;enuf>enough;
dont>don't;cant>can't;didnt>didn't;doesnt>doesn't;isnt>isn't;wasnt>wasn't;
couldnt>couldn't;wouldnt>wouldn't;shouldnt>shouldn't;havent>haven't;im>I'm;ive>I've;
youre>you're;theyre>they're;thats>that's;whats>what's;theres>there's;hes>he's;shes>she's`
    .split(';')
    .map((pair) => pair.trim())
    .filter(Boolean)
    .map((pair) => pair.split('>')),
)

// Words that are often mixed up. noisy = very common, so only flagged on request.
const LOOKALIKE_GROUPS = [
  { words: [['their', 'belonging to them'], ['there', 'a place, or "there is"'], ["they're", 'short for "they are"']] },
  { words: [['your', 'belonging to you'], ["you're", 'short for "you are"']] },
  { words: [['its', 'belonging to it'], ["it's", 'short for "it is"']] },
  { words: [['then', 'next, or at that time'], ['than', 'used to compare things']] },
  { words: [['were', 'past of "are"'], ['where', 'a place or position'], ["we're", 'short for "we are"']] },
  { words: [['affect', 'to change something'], ['effect', 'the result of a change']] },
  { words: [['accept', 'to receive or agree'], ['except', 'but not, apart from']] },
  { words: [['quiet', 'not noisy'], ['quite', 'fairly or very']] },
  { words: [['weather', 'rain, sun and wind'], ['whether', 'if']] },
  { words: [['loose', 'not tight'], ['lose', 'to misplace, or not win']] },
  { words: [['hear', 'listen with your ears'], ['here', 'in this place']] },
  { words: [['write', 'put words on paper'], ['right', 'correct, or the opposite of left']] },
  { words: [['whole', 'all of something'], ['hole', 'an empty space']] },
  { words: [['past', 'an earlier time'], ['passed', 'went by, or succeeded']] },
  { words: [['threw', 'past of "throw"'], ['through', 'from one side to the other']] },
  { words: [['piece', 'a part of something'], ['peace', 'calm, no war']] },
  { noisy: true, words: [['to', 'towards, or part of a verb'], ['too', 'also, or very'], ['two', 'the number 2']] },
  { noisy: true, words: [['of', 'belonging to, made from'], ['off', 'not on, away']] },
  { noisy: true, words: [['know', 'to understand'], ['no', 'the opposite of yes']] },
  { noisy: true, words: [['by', 'near, or done by'], ['buy', 'to purchase']] },
  { noisy: true, words: [['was', 'past of "is"'], ['saw', 'past of "see"']] },
  { noisy: true, words: [['from', 'where something starts'], ['form', 'a shape, or a document']] },
]

const LOOKALIKE = {}
LOOKALIKE_GROUPS.forEach((group) => {
  group.words.forEach(([word, meaning]) => {
    LOOKALIKE[word] = { group, meaning }
  })
})

const COULD_WORDS = new Set(['could', 'would', 'should', 'must', 'might'])
const REPEAT_OK = new Set(['had', 'that', 'is', 'very', 'so', 'no'])

const VOCAB_LIST = `the be to of and a in that have it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are was were been has had did said made find long down may part such called water little very still own thing man here through much before great mean old same tell boy follow came show around form three small set put end does another large must big turned why asked went men read need land different home move try kind hand picture again change off play spell air away animal house point page letter mother answer found study learn should world high every near add food between below country plant last school father keep tree never start city earth eye light thought head under story saw left few while along might close something seem next hard open example begin life always those both paper together group often run important until children side feet car mile night walk white sea began grow took river four carry state once book hear stop without second later miss idea enough eat face watch far real almost let above girl sometimes mountain cut young talk soon list song being leave family body music color stand sun questions fish area mark dog horse birds problem complete room knew since ever piece told usually friends easy heard order red door sure become top ship across today during short better best however low hours black happened whole measure remember early reached listen wind rock space covered fast several hold himself toward five step morning passed true hundred against pattern table north slowly money map farm pulled draw voice seen cold cried plan notice south sing war ground fall king town done road half ten fly gave box finally wait correct oh quickly person became minutes strong front feel fact street decided contain course surface produce building ocean class note nothing rest carefully inside stay green known island week less machine base ago stood plane system behind ran round boat game force brought understand warm common bring explain dry though language shape deep thousands yes clear yet government filled heat full hot check object rule among power cannot able six size dark ball material special heavy fine pair circle include built matter square perhaps felt suddenly test direction center ready anything divided general energy subject moon region return believe dance members picked simple paint mind love cause rain exercise train blue wish drop developed window difference distance heart sit summer wall forest probably legs sat main winter wide written length reason kept interest arms brother race present beautiful store job edge past sign record finished discovered wild happy beside gone sky glass million west lay weather root meet third months raised represent soft whether clothes flowers shall teacher held describe drive cross speak solve appear metal son either ice sleep village result jumped snow ride care floor hill pushed baby buy century outside everything tall already instead phrase soil bed copy free hope spring case laughed nation quite type themselves temperature bright lead everyone method section lake within hair age amount scale although broken moment tiny possible gold milk quiet natural lot stone act build middle speed count cat someone sail rolled bear wonder smiled angle bottom trip hole poor fight surprise died beat exactly remain dress iron fingers row least catch climbed wrote shouted continued itself else plains gas burning design joined foot law ears grass grew skin valley key president brown trouble cool cloud lost sent symbols wear bad save experiment engine alone drawing east pay single touch information express mouth yard equal yourself control practice report straight rise statement stick party seeds suppose woman coast bank period wire choose clean visit bit whose received garden please strange caught fell team captain direct ring serve child increase history cost maybe business separate break uncle flow lady students human art feeling supply corner electric insects crops tone hit sand doctor provide thus cook bones board modern mine fit addition belong safe guess silent trade rather compare crowd poem enjoy except expect flat seven interesting sense string blow famous value wings movement exciting thick tried peace friend definitely receive beginning writing necessary tomorrow homework assignment question grammar spelling sentence reading really especially everybody everywhere paragraph library favourite favorite birthday holiday weekend lesson exam project science maths english message email phone computer internet website video photo`

const VOCAB = [...new Set(VOCAB_LIST.split(/\s+/).filter(Boolean))]
Object.values(MISSPELLINGS).forEach((fixed) => {
  const w = fixed.toLowerCase()
  if (!w.includes(' ') && !VOCAB.includes(w)) VOCAB.push(w)
})

const ISSUE_META = {
  spelling: { label: 'Spelling', chip: 'bg-red-100 text-red-800', line: '#dc2626', style: 'wavy', mark: 'rgba(239,68,68,0.16)' },
  lookalike: { label: 'Look-alike word', chip: 'bg-blue-100 text-blue-800', line: '#2563eb', style: 'dotted', mark: 'rgba(59,130,246,0.16)' },
  capital: { label: 'Capital letter', chip: 'bg-amber-100 text-amber-900', line: '#d97706', style: 'solid', mark: 'rgba(245,158,11,0.18)' },
  grammar: { label: 'Grammar', chip: 'bg-amber-100 text-amber-900', line: '#d97706', style: 'solid', mark: 'rgba(245,158,11,0.18)' },
  repeat: { label: 'Repeated word', chip: 'bg-purple-100 text-purple-800', line: '#7c3aed', style: 'solid', mark: 'rgba(139,92,246,0.16)' },
}

/* ------------------------------------------------------------------ */
/* HELPERS                                                             */
/* ------------------------------------------------------------------ */

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }

    const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
    if (!FONTS[merged.font]) merged.font = DEFAULT_SETTINGS.font
    if (!PAPERS[merged.paper]) merged.paper = DEFAULT_SETTINGS.paper
    if (!INKS[merged.ink]) merged.ink = DEFAULT_SETTINGS.ink
    return merged
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

function loadText() {
  try {
    return localStorage.getItem(TEXT_KEY) || ''
  } catch {
    return ''
  }
}

function matchCase(original, replacement) {
  if (!original || !replacement) return replacement

  if (
    original.length > 1 &&
    original === original.toUpperCase() &&
    original !== original.toLowerCase()
  ) {
    return replacement.toUpperCase()
  }

  if (original[0] !== original[0].toLowerCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1)
  }

  return replacement
}

const capitaliseFirst = (s) => s.replace(/\p{L}/u, (c) => c.toUpperCase())

// Edit distance that counts a swapped pair of letters as one mistake
function editDistance(a, b) {
  const m = a.length
  const n = b.length
  if (!m) return n
  if (!n) return m

  const d = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = 0; i <= m; i += 1) d[i][0] = i
  for (let j = 0; j <= n; j += 1) d[0][j] = j

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)

      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      }
    }
  }

  return d[m][n]
}

// Word suggestions: known mistakes, then similar spellings, then same start
function getSuggestions(token) {
  const w = token.toLowerCase().replace(/’/g, "'")
  if (w.length < 2) return []

  const out = []
  const push = (word) => {
    if (word !== w && !out.includes(word)) out.push(word)
  }

  if (MISSPELLINGS[w]) push(MISSPELLINGS[w])

  if (w.length >= 3) {
    const maxDistance = w.length >= 6 ? 2 : 1
    const fuzzy = []

    VOCAB.forEach((v) => {
      if (Math.abs(v.length - w.length) > 2) return
      const distance = editDistance(w, v)
      if (distance > 0 && distance <= maxDistance) fuzzy.push([distance, v])
    })

    fuzzy.sort((a, b) => a[0] - b[0])
    fuzzy.forEach(([, v]) => push(v))
  }

  VOCAB.forEach((v) => v.startsWith(w) && push(v))

  return out.slice(0, 6).map((s) => matchCase(token, s))
}

function tokenize(text) {
  const tokens = []
  const re = /\p{L}[\p{L}'’]*/gu
  let m

  while ((m = re.exec(text))) {
    const word = m[0].replace(/['’]+$/, '')
    tokens.push({
      start: m.index,
      end: m.index + word.length,
      word,
      lower: word.toLowerCase().replace(/’/g, "'"),
    })
  }

  return tokens
}

/**
 * Finds problems in the text. Each word produces at most one issue.
 */
function analyse(text, tokens, settings, ignored) {
  const issues = []
  if (!text || !settings.writingHelp) return issues

  tokens.forEach((tok, index) => {
    const { start, end, word, lower } = tok
    const prev = index > 0 ? tokens[index - 1] : null

    const gap = text.slice(prev ? prev.end : 0, start)
    const sentenceStart = !prev || /[.!?]/.test(gap) || gap.includes('\n')
    const spacesOnly = /^[ \t]+$/.test(gap)

    const make = (type, message, options, extra = {}) => ({
      id: `${type}-${start}`,
      type,
      start,
      end,
      replaceStart: start,
      word,
      key: `${type}:${lower}`,
      message,
      options,
      ...extra,
    })

    let issue = null

    if (MISSPELLINGS[lower]) {
      const fixed = matchCase(word, MISSPELLINGS[lower])
      issue = make('spelling', `Check the spelling of “${word}”.`, [
        { label: fixed, replacement: fixed },
      ])
    } else if (word === 'i' || /^i'(m|ve|ll|d)$/.test(word)) {
      const fixed = `I${word.slice(1)}`
      issue = make('capital', 'The word “I” is always a capital letter.', [
        { label: fixed, replacement: fixed },
      ])
    } else if (prev && lower === 'of' && COULD_WORDS.has(prev.lower) && spacesOnly) {
      issue = make('grammar', `Did you mean “${prev.word} have”?`, [
        { label: 'have', replacement: 'have' },
      ])
    } else if (prev && prev.lower === lower && spacesOnly && !REPEAT_OK.has(lower)) {
      issue = make(
        'repeat',
        `“${word}” is written twice.`,
        [{ label: 'Remove repeated word', replacement: '' }],
        { replaceStart: prev.end },
      )
    } else if (sentenceStart && word.length > 1 && /^\p{Ll}/u.test(word)) {
      const fixed = capitaliseFirst(word)
      issue = make('capital', 'Sentences start with a capital letter.', [
        { label: fixed, replacement: fixed },
      ])
    } else if (settings.lookAlikes && LOOKALIKE[lower]) {
      const { group, meaning } = LOOKALIKE[lower]

      if (!group.noisy || settings.allLookAlikes) {
        const options = group.words
          .filter(([w]) => w !== lower)
          .map(([w, m]) => ({
            label: matchCase(word, w),
            replacement: matchCase(word, w),
            note: m,
          }))

        issue = make('lookalike', `Check this word. “${word}” means: ${meaning}.`, options)
      }
    }

    if (issue && !ignored.has(issue.key)) issues.push(issue)
  })

  return issues
}

// Splits text into short pieces so the browser voice does not cut out
function chunkText(str, base = 0) {
  const chunks = []
  const re = /[^.!?\n]+[.!?]*/g
  let m

  while ((m = re.exec(str))) {
    if (!m[0].trim()) continue

    if (m[0].length <= 220) {
      chunks.push({ text: m[0], start: base + m.index })
      continue
    }

    let pos = m[0].search(/\S/)
    let piece = ''
    let pieceStart = pos

    for (const w of m[0].match(/\S+\s*/g) || []) {
      if (piece && piece.length + w.length > 200) {
        chunks.push({ text: piece, start: base + m.index + pieceStart })
        piece = ''
        pieceStart = pos
      }
      piece += w
      pos += w.length
    }

    if (piece) chunks.push({ text: piece, start: base + m.index + pieceStart })
  }

  return chunks
}

/* ---------------------------- handwriting ---------------------------- */

function strokeCenterY(stroke) {
  let min = Infinity
  let max = -Infinity
  for (const p of stroke.pts) {
    if (p.y < min) min = p.y
    if (p.y > max) max = p.y
  }
  return (min + max) / 2
}

// Groups strokes into lines of writing, top to bottom
function groupLines(strokes, rowHeight) {
  const sorted = [...strokes].sort((a, b) => strokeCenterY(a) - strokeCenterY(b))
  const lines = []

  sorted.forEach((stroke) => {
    const cy = strokeCenterY(stroke)
    const last = lines[lines.length - 1]

    if (last && Math.abs(cy - last.mean) <= rowHeight * 0.55) {
      last.strokes.push(stroke)
      last.sum += cy
      last.mean = last.sum / last.strokes.length
    } else {
      lines.push({ strokes: [stroke], sum: cy, mean: cy })
    }
  })

  // Within a line, keep the order the strokes were drawn in
  lines.forEach((line) => line.strokes.sort((a, b) => a.pts[0].t - b.pts[0].t))
  return lines
}

function buildInk(strokes) {
  const t0 = Math.min(...strokes.map((s) => s.pts[0].t))

  return strokes.map((s) => [
    s.pts.map((p) => Math.round(p.x)),
    s.pts.map((p) => Math.round(p.y)),
    s.pts.map((p) => Math.max(0, Math.round(p.t - t0))),
  ])
}

// Sends one line of ink for recognition and returns the candidate readings
async function recognize(strokes, width, height, signal) {
  const response = await fetch(RECOGNIZE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      options: 'enable_pre_space',
      requests: [
        {
          writing_guide: { writing_area_width: width, writing_area_height: height },
          ink: buildInk(strokes),
          language: 'en',
        },
      ],
    }),
  })

  if (!response.ok) throw new Error(`HTTP ${response.status}`)

  const data = await response.json()
  if (data[0] !== 'SUCCESS') return []

  return (data[1]?.[0]?.[1] || []).map((c) => c.trim()).filter(Boolean)
}

function distanceToSegment(p, a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSquared = dx * dx + dy * dy

  let t = lengthSquared ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared : 0
  t = Math.max(0, Math.min(1, t))

  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

function strokeHit(stroke, p, radius) {
  const reach = radius + stroke.width / 2
  if (stroke.pts.length === 1) {
    return Math.hypot(p.x - stroke.pts[0].x, p.y - stroke.pts[0].y) <= reach
  }
  for (let i = 1; i < stroke.pts.length; i += 1) {
    if (distanceToSegment(p, stroke.pts[i - 1], stroke.pts[i]) <= reach) return true
  }
  return false
}

function drawStroke(ctx, stroke) {
  const pts = stroke.pts

  ctx.setLineDash([])
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = stroke.width
  ctx.strokeStyle = stroke.converted ? 'rgba(100,116,139,0.5)' : stroke.color
  ctx.fillStyle = ctx.strokeStyle

  if (pts.length === 1) {
    ctx.beginPath()
    ctx.arc(pts[0].x, pts[0].y, stroke.width / 2, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  ctx.beginPath()
  ctx.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = (pts[i].x + pts[i + 1].x) / 2
    const my = (pts[i].y + pts[i + 1].y) / 2
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my)
  }
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y)
  ctx.stroke()
}

function drawRules(ctx, width, rows, rowHeight) {
  ctx.lineWidth = 1.5
  ctx.lineCap = 'butt'

  for (let r = 0; r < rows; r += 1) {
    const baseline = r * rowHeight + rowHeight * 0.74
    const midline = r * rowHeight + rowHeight * 0.46

    ctx.setLineDash([])
    ctx.strokeStyle = 'rgba(71,85,105,0.55)'
    ctx.beginPath()
    ctx.moveTo(12, baseline)
    ctx.lineTo(width - 12, baseline)
    ctx.stroke()

    ctx.setLineDash([6, 6])
    ctx.strokeStyle = 'rgba(71,85,105,0.28)'
    ctx.beginPath()
    ctx.moveTo(12, midline)
    ctx.lineTo(width - 12, midline)
    ctx.stroke()
  }

  ctx.setLineDash([])
}

/* ------------------------------------------------------------------ */
/* PAGE                                                                */
/* ------------------------------------------------------------------ */

export default function TextAssistance() {
  const [text, setText] = useState(loadText)
  const [history, setHistory] = useState([])
  const [settings, setSettings] = useState(loadSettings)

  const [tool, setTool] = useState('pen')
  const [inkStats, setInkStats] = useState({ pending: 0, total: 0, canUndo: false, canRedo: false })
  const [recognizing, setRecognizing] = useState(false)
  const [recError, setRecError] = useState('')

  const [selected, setSelected] = useState(null)
  const [reading, setReading] = useState(null)
  const [target, setTarget] = useState(null)
  const [ignored, setIgnored] = useState([])
  const [typing, setTyping] = useState(false)

  const [panel, setPanel] = useState('board')
  const [saveState, setSaveState] = useState('saved')
  const [copied, setCopied] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)

  const [voices, setVoices] = useState([])
  const [speaking, setSpeaking] = useState(false)
  const [paused, setPaused] = useState(false)
  const [speakRange, setSpeakRange] = useState(null)

  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const sizeRef = useRef({ w: 0, h: 0 })
  const strokesRef = useRef([])
  const historyRef = useRef([])
  const redoRef = useRef([])
  const drawingRef = useRef(null)
  const penSeenRef = useRef(false)
  const convertTimerRef = useRef(null)
  const recognizingRef = useRef(false)
  const speakTokenRef = useRef(0)

  const textRef = useRef(text)
  const targetRef = useRef(null)
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  const paper = PAPERS[settings.paper]

  function update(patch) {
    setSettings((prev) => ({ ...prev, ...patch }))
  }

  const typo = {
    fontFamily: FONTS[settings.font].css,
    fontSize: `${settings.size}px`,
    lineHeight: settings.lineHeight,
    letterSpacing: `${settings.letterSpacing}em`,
    wordSpacing: `${settings.wordSpacing}em`,
  }

  /* ------------------------- derived data ------------------------- */

  const ignoredSet = useMemo(() => new Set(ignored), [ignored])
  const tokens = useMemo(() => tokenize(text), [text])

  const issues = useMemo(
    () => analyse(text, tokens, settings, ignoredSet),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text, tokens, settings.writingHelp, settings.lookAlikes, settings.allLookAlikes, ignoredSet],
  )

  const issueByStart = useMemo(() => {
    const map = new Map()
    issues.forEach((issue) => map.set(issue.start, issue))
    return map
  }, [issues])

  const fixableIssues = issues.filter(
    (i) => i.type !== 'lookalike' && i.options.length === 1,
  )

  const selectedValid =
    selected && selected.end <= text.length && selected.end > selected.start
  const selectedWord = selectedValid ? text.slice(selected.start, selected.end) : ''
  const selectedIssue = selectedValid ? issueByStart.get(selected.start) || null : null

  const chips = useMemo(() => {
    if (!selectedWord) return []

    const list = []
    const seen = new Set()
    const add = (chip) => {
      if (!seen.has(chip.label)) {
        seen.add(chip.label)
        list.push(chip)
      }
    }

    if (selectedIssue) {
      selectedIssue.options.forEach((o) =>
        add({
          label: o.label,
          value: o.replacement,
          note: o.note,
          from: selectedIssue.replaceStart,
          to: selectedIssue.end,
        }),
      )
    }

    getSuggestions(selectedWord).forEach((s) =>
      add({ label: s, value: s, from: selected.start, to: selected.end }),
    )

    return list.slice(0, 8)
  }, [selectedWord, selectedIssue, selected])

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0

  const voiceOptions = useMemo(
    () =>
      [...voices].sort(
        (a, b) =>
          Number(b.lang.startsWith('en')) - Number(a.lang.startsWith('en')) ||
          a.name.localeCompare(b.name),
      ),
    [voices],
  )

  /* ---------------------------- effects ---------------------------- */

  useEffect(() => {
    setSaveState('saving')
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(TEXT_KEY, text)
        setSaveState('saved')
      } catch {
        setSaveState('error')
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [text])

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      /* storage unavailable */
    }
  }, [settings])

  useEffect(() => {
    const google = FONTS[settings.font].google
    if (!google) return

    const id = `font-${settings.font}`
    if (document.getElementById(id)) return

    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = `https://fonts.googleapis.com/css2?family=${google}&display=swap`
    document.head.appendChild(link)
  }, [settings.font])

  useEffect(() => {
    if (!TTS) return undefined

    const load = () => setVoices(window.speechSynthesis.getVoices())
    load()
    window.speechSynthesis.addEventListener('voiceschanged', load)

    return () => window.speechSynthesis.removeEventListener('voiceschanged', load)
  }, [])

  useEffect(
    () => () => {
      clearTimeout(convertTimerRef.current)
      if (TTS) window.speechSynthesis.cancel()
    },
    [],
  )

  // Size the canvas to its container and the chosen number of lines
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return undefined

    const apply = () => {
      const canvas = canvasRef.current
      if (!canvas) return

      const dpr = window.devicePixelRatio || 1
      const w = wrap.clientWidth
      const h = settings.rows * settings.rowHeight

      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0)

      sizeRef.current = { w, h }
      redraw()
    }

    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(wrap)

    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.rows, settings.rowHeight])

  useEffect(() => {
    redraw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.ruled, settings.paper])

  /* ----------------------------- canvas ----------------------------- */

  function redraw() {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    const { w, h } = sizeRef.current
    const s = settingsRef.current

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = PAPERS[s.paper].bg
    ctx.fillRect(0, 0, w, h)

    if (s.ruled) drawRules(ctx, w, s.rows, s.rowHeight)
    strokesRef.current.forEach((stroke) => drawStroke(ctx, stroke))
  }

  function syncInk() {
    const strokes = strokesRef.current
    setInkStats({
      pending: strokes.filter((st) => !st.converted).length,
      total: strokes.length,
      canUndo: historyRef.current.length > 0,
      canRedo: redoRef.current.length > 0,
    })
  }

  function pushHistory(snapshot) {
    historyRef.current = [...historyRef.current.slice(-49), snapshot]
    redoRef.current = []
  }

  function pointFrom(event) {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      t: event.timeStamp,
    }
  }

  function eraseAt(p) {
    const drawing = drawingRef.current
    const remaining = strokesRef.current.filter((st) => !strokeHit(st, p, 14))

    if (remaining.length !== strokesRef.current.length) {
      if (!drawing.changed) {
        pushHistory(drawing.before)
        drawing.changed = true
      }
      strokesRef.current = remaining
      redraw()
    }
  }

  function handlePointerDown(e) {
    if (e.pointerType === 'pen') penSeenRef.current = true
    if (e.pointerType === 'touch' && penSeenRef.current) return // palm rejection
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (drawingRef.current) return

    e.currentTarget.setPointerCapture(e.pointerId)
    clearTimeout(convertTimerRef.current)

    const p = pointFrom(e)

    if (tool === 'erase') {
      drawingRef.current = {
        erasing: true,
        pointerId: e.pointerId,
        before: strokesRef.current,
        changed: false,
      }
      eraseAt(p)
      return
    }

    const s = settingsRef.current
    const stroke = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      pts: [p],
      color: INKS[s.ink].color,
      width: s.penWidth,
      converted: false,
    }

    drawingRef.current = { stroke, pointerId: e.pointerId }

    const ctx = canvasRef.current.getContext('2d')
    drawStroke(ctx, stroke)
  }

  function handlePointerMove(e) {
    const drawing = drawingRef.current
    if (!drawing || drawing.pointerId !== e.pointerId) return

    const events = e.nativeEvent.getCoalescedEvents?.() || [e.nativeEvent]

    events.forEach((ev) => {
      const p = pointFrom(ev)

      if (drawing.erasing) {
        eraseAt(p)
        return
      }

      const { stroke } = drawing
      const last = stroke.pts[stroke.pts.length - 1]
      if (Math.hypot(p.x - last.x, p.y - last.y) < 0.6) return

      stroke.pts.push(p)

      const ctx = canvasRef.current.getContext('2d')
      ctx.setLineDash([])
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.lineWidth = stroke.width
      ctx.strokeStyle = stroke.color
      ctx.beginPath()
      ctx.moveTo(last.x, last.y)
      ctx.lineTo(p.x, p.y)
      ctx.stroke()
    })
  }

  function handlePointerUp(e) {
    const drawing = drawingRef.current
    if (!drawing || drawing.pointerId !== e.pointerId) return
    drawingRef.current = null

    if (drawing.erasing) {
      syncInk()
      return
    }

    pushHistory(strokesRef.current)
    strokesRef.current = [...strokesRef.current, drawing.stroke]
    syncInk()
    scheduleConvert()
  }

  function undoInk() {
    if (!historyRef.current.length) return
    redoRef.current = [...redoRef.current, strokesRef.current]
    strokesRef.current = historyRef.current[historyRef.current.length - 1]
    historyRef.current = historyRef.current.slice(0, -1)
    redraw()
    syncInk()
  }

  function redoInk() {
    if (!redoRef.current.length) return
    historyRef.current = [...historyRef.current, strokesRef.current]
    strokesRef.current = redoRef.current[redoRef.current.length - 1]
    redoRef.current = redoRef.current.slice(0, -1)
    redraw()
    syncInk()
  }

  function clearBoard() {
    if (!strokesRef.current.length) return
    clearTimeout(convertTimerRef.current)
    pushHistory(strokesRef.current)
    strokesRef.current = []
    redraw()
    syncInk()
  }

  /* --------------------------- recognition --------------------------- */

  function scheduleConvert() {
    clearTimeout(convertTimerRef.current)
    const s = settingsRef.current
    if (!s.autoConvert || !s.consent) return
    convertTimerRef.current = setTimeout(() => convertInk(), s.convertDelay * 1000)
  }

  function commitText(next, { keepReading = false } = {}) {
    const prev = textRef.current
    if (next === prev) return

    setHistory((h) => [...h.slice(-49), prev])
    textRef.current = next
    setText(next)
    if (!keepReading) setReading(null)
  }

  async function convertInk() {
    clearTimeout(convertTimerRef.current)
    if (recognizingRef.current) return

    const s = settingsRef.current
    const pending = strokesRef.current.filter((st) => !st.converted)
    if (!pending.length) return

    if (!s.consent) {
      setRecError('Allow handwriting recognition first (see the box above the board).')
      return
    }

    recognizingRef.current = true
    setRecognizing(true)
    setRecError('')

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 12000)
    let hadError = false

    try {
      const { w } = sizeRef.current
      const lines = groupLines(pending, s.rowHeight)
      const done = new Set()
      const pieces = []
      let failed = 0

      for (const line of lines) {
        const candidates = await recognize(line.strokes, w, s.rowHeight, controller.signal)

        if (!candidates.length) {
          failed += 1
          continue
        }

        line.strokes.forEach((st) => done.add(st.id))
        pieces.push({ mean: line.mean, candidates })
      }

      if (pieces.length) {
        let joined = ''
        pieces.forEach((piece, i) => {
          if (i > 0) joined += piece.mean - pieces[i - 1].mean > s.rowHeight * 1.6 ? '\n' : ' '
          joined += piece.candidates[0]
        })

        const alternatives = pieces.length === 1 ? pieces[0].candidates.slice(1, 5) : []
        const current = textRef.current
        const rewrite = targetRef.current

        if (rewrite) {
          let word = joined.replace(/\s+/g, '')
          if (/^\p{Lu}/u.test(rewrite.word) && /^\p{Ll}/u.test(word)) word = capitaliseFirst(word)

          commitText(current.slice(0, rewrite.start) + word + current.slice(rewrite.end), {
            keepReading: true,
          })
          setSelected({ start: rewrite.start, end: rewrite.start + word.length })
          setReading({ start: rewrite.start, end: rewrite.start + word.length, alternatives })
          targetRef.current = null
          setTarget(null)
        } else {
          let piece = joined
          if (s.autoCapital && /(^|[.!?]\s*|\n\s*)$/.test(current)) piece = capitaliseFirst(piece)

          const needsSpace = current && !/\s$/.test(current) && !/^[.,!?;:)\n]/.test(piece)
          const prefix = needsSpace ? ' ' : ''
          const start = current.length + prefix.length

          commitText(current + prefix + piece, { keepReading: true })
          setReading({ start, end: start + piece.length, alternatives })
          setSelected(null)
        }

        strokesRef.current = strokesRef.current.map((st) =>
          done.has(st.id) ? { ...st, converted: true } : st,
        )
        historyRef.current = []
        redoRef.current = []
        redraw()
        syncInk()
      }

      if (failed) {
        hadError = true
        setRecError(
          'Some writing could not be read. Try writing a little larger and sitting on the lines, then press Convert again.',
        )
      }
    } catch (error) {
      hadError = true
      setRecError(
        error.name === 'AbortError'
          ? 'The handwriting service took too long to answer. Check your connection and try again.'
          : 'Could not reach the handwriting service. Check your internet connection and press Convert again. Your writing is still on the board.',
      )
    } finally {
      clearTimeout(timeout)
      recognizingRef.current = false
      setRecognizing(false)

      // Strokes drawn while we were reading are picked up next
      if (!hadError && strokesRef.current.some((st) => !st.converted)) scheduleConvert()
    }
  }

  async function startRewrite() {
    if (!selectedValid) return

    if (strokesRef.current.some((st) => !st.converted)) {
      await convertInk()
      if (strokesRef.current.some((st) => !st.converted)) {
        setRecError('Convert or clear your current writing first, then rewrite the word.')
        return
      }
    }

    const next = { start: selected.start, end: selected.end, word: selectedWord }
    targetRef.current = next
    setTarget(next)
    setTool('pen')
    wrapRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }

  function cancelRewrite() {
    targetRef.current = null
    setTarget(null)
  }

  /* ----------------------------- text edits ----------------------------- */

  function replaceRange(from, to, value) {
    const current = textRef.current
    commitText(current.slice(0, from) + value + current.slice(to))
    setSelected(value ? { start: from, end: from + value.length } : null)
  }

  function applyChip(chip) {
    replaceRange(chip.from, chip.to, chip.value)
  }

  function applyAlternative(candidate) {
    if (!reading) return
    const current = textRef.current
    const old = current.slice(reading.start, reading.end)
    const replacement = matchCase(old, candidate)

    commitText(
      current.slice(0, reading.start) + replacement + current.slice(reading.end),
      { keepReading: true },
    )
    setReading({
      start: reading.start,
      end: reading.start + replacement.length,
      alternatives: [old, ...reading.alternatives.filter((a) => a !== candidate)].slice(0, 4),
    })
    setSelected(null)
  }

  function deleteSelectedWord() {
    if (!selectedValid) return
    const current = textRef.current
    let from = selected.start
    let to = selected.end

    if (current[to] === ' ') to += 1
    else if (from > 0 && current[from - 1] === ' ') from -= 1

    commitText(current.slice(0, from) + current.slice(to))
    setSelected(null)
  }

  function ignoreIssue(issue) {
    setIgnored((prev) => (prev.includes(issue.key) ? prev : [...prev, issue.key]))
  }

  function fixAll() {
    if (!fixableIssues.length) return

    let next = textRef.current
    ;[...fixableIssues]
      .sort((a, b) => b.replaceStart - a.replaceStart)
      .forEach((issue) => {
        next =
          next.slice(0, issue.replaceStart) +
          issue.options[0].replacement +
          next.slice(issue.end)
      })

    commitText(next)
    setSelected(null)
  }

  function addNewLine() {
    const current = textRef.current
    if (current && !current.endsWith('\n')) commitText(`${current}\n`)
  }

  function undoText() {
    if (!history.length) return
    const previous = history[history.length - 1]
    setHistory((h) => h.slice(0, -1))
    textRef.current = previous
    setText(previous)
    setSelected(null)
    setReading(null)
  }

  function toggleTyping() {
    if (!typing) setHistory((h) => [...h.slice(-49), textRef.current])
    setTyping((v) => !v)
    setSelected(null)
    setReading(null)
  }

  function handleTyped(e) {
    textRef.current = e.target.value
    setText(e.target.value)
  }

  function clearText() {
    if (!confirmClear) {
      setConfirmClear(true)
      setTimeout(() => setConfirmClear(false), 3000)
      return
    }
    setConfirmClear(false)
    commitText('')
    setSelected(null)
  }

  async function copyText() {
    if (!text.trim()) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  function downloadText() {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'my-writing.txt'
    link.click()
    URL.revokeObjectURL(url)
  }

  /* ----------------------------- read aloud ----------------------------- */

  function stopSpeaking() {
    if (!TTS) return
    speakTokenRef.current += 1
    window.speechSynthesis.cancel()
    setSpeaking(false)
    setPaused(false)
    setSpeakRange(null)
  }

  function speakText(str, base = 0) {
    if (!TTS || !str.trim()) return

    window.speechSynthesis.cancel()
    speakTokenRef.current += 1
    const token = speakTokenRef.current

    const chunks = chunkText(str, base)
    if (!chunks.length) return

    const voice = voices.find((v) => v.voiceURI === settings.voiceURI)
    let index = 0

    setSpeaking(true)
    setPaused(false)

    const next = () => {
      if (token !== speakTokenRef.current) return

      if (index >= chunks.length) {
        setSpeaking(false)
        setPaused(false)
        setSpeakRange(null)
        return
      }

      const chunk = chunks[index]
      index += 1

      const utterance = new SpeechSynthesisUtterance(chunk.text)
      utterance.rate = settings.speechRate
      if (voice) {
        utterance.voice = voice
        utterance.lang = voice.lang
      }

      utterance.onstart = () => {
        if (token === speakTokenRef.current) {
          setSpeakRange({ start: chunk.start, end: chunk.start + chunk.text.length })
        }
      }

      utterance.onboundary = (event) => {
        if (token !== speakTokenRef.current) return
        if (event.name && event.name !== 'word') return

        const rest = chunk.text.slice(event.charIndex)
        const spaceAt = rest.search(/\s/)
        const length = event.charLength || (spaceAt === -1 ? rest.length : spaceAt)
        const start = chunk.start + event.charIndex

        setSpeakRange({ start, end: start + Math.max(1, length) })
      }

      utterance.onend = next

      utterance.onerror = (event) => {
        if (token !== speakTokenRef.current) return
        if (event.error === 'canceled' || event.error === 'interrupted') return
        setSpeaking(false)
        setPaused(false)
        setSpeakRange(null)
      }

      window.speechSynthesis.speak(utterance)
    }

    setTimeout(next, 80)
  }

  function togglePause() {
    if (!TTS) return
    if (paused) {
      window.speechSynthesis.resume()
      setPaused(false)
    } else {
      window.speechSynthesis.pause()
      setPaused(true)
    }
  }

  /* ----------------------------- text view ----------------------------- */

  const textSegments = []
  {
    let pos = 0

    tokens.forEach((tok) => {
      if (tok.start > pos) textSegments.push(text.slice(pos, tok.start))

      const issue = issueByStart.get(tok.start)
      const meta = issue ? ISSUE_META[issue.type] : null
      const isSelected = selectedValid && selected.start === tok.start
      const isSpeaking =
        speakRange && tok.start < speakRange.end && tok.end > speakRange.start

      let style
      if (isSpeaking) {
        style = { backgroundColor: 'rgba(250,204,21,0.7)' }
      } else if (isSelected) {
        style = { backgroundColor: 'rgba(13,148,136,0.28)' }
      } else if (meta) {
        style = { backgroundColor: meta.mark }
      }

      if (meta) {
        style = {
          ...style,
          textDecorationLine: 'underline',
          textDecorationStyle: meta.style,
          textDecorationColor: meta.line,
          textDecorationThickness: '2px',
          textUnderlineOffset: '5px',
        }
      }

      textSegments.push(
        <span
          key={tok.start}
          role="button"
          tabIndex={0}
          onClick={() => setSelected({ start: tok.start, end: tok.end })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setSelected({ start: tok.start, end: tok.end })
            }
          }}
          className="cursor-pointer rounded px-0.5 hover:bg-black/10"
          style={style}
        >
          {text.slice(tok.start, tok.end)}
        </span>,
      )

      pos = tok.end
    })

    textSegments.push(text.slice(pos))
  }

  const selectedMeta = selectedIssue ? ISSUE_META[selectedIssue.type] : null

  /* -------------------------------- UI -------------------------------- */

  return (
    <main className="min-h-screen bg-[#f6f8f7] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <header className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">
              Reading tools
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              Handwriting board
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Write with a pen, your finger or the mouse. Your handwriting is turned
              into text, and you can tap any word to fix it, hear it, or write it
              again.
            </p>
          </div>

          <Link
            to="/realtime-reader"
            state={{ text }}
            className="inline-flex items-center justify-center rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2"
          >
            Open real-time reader
          </Link>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="min-w-0 space-y-6">
            {/* ------------------------- Board ------------------------- */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg bg-slate-100 p-1">
                  {[
                    ['pen', 'Pen'],
                    ['erase', 'Eraser'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTool(id)}
                      aria-pressed={tool === id}
                      className={`rounded-md px-4 py-2 text-sm font-semibold transition ${
                        tool === id
                          ? 'bg-white text-teal-800 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5" role="group" aria-label="Pen colour">
                  {Object.entries(INKS).map(([id, ink]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        update({ ink: id })
                        setTool('pen')
                      }}
                      aria-label={ink.label}
                      aria-pressed={settings.ink === id}
                      className={`h-8 w-8 rounded-full border-2 transition ${
                        settings.ink === id
                          ? 'border-teal-600 ring-2 ring-teal-200'
                          : 'border-white ring-1 ring-slate-300'
                      }`}
                      style={{ backgroundColor: ink.color }}
                    />
                  ))}
                </div>

                <ToolButton onClick={undoInk} disabled={!inkStats.canUndo}>
                  Undo
                </ToolButton>
                <ToolButton onClick={redoInk} disabled={!inkStats.canRedo}>
                  Redo
                </ToolButton>
                <ToolButton onClick={clearBoard} disabled={!inkStats.total} danger>
                  Clear board
                </ToolButton>

                <div className="ml-auto flex items-center gap-3">
                  <span className="text-xs text-slate-500" aria-live="polite">
                    {recognizing
                      ? 'Reading your writing…'
                      : inkStats.pending > 0
                      ? settings.autoConvert && settings.consent
                        ? 'Pause and it turns into text'
                        : `${inkStats.pending} stroke${inkStats.pending === 1 ? '' : 's'} to convert`
                      : ''}
                  </span>

                  <ToolButton
                    onClick={convertInk}
                    disabled={recognizing || inkStats.pending === 0}
                    primary
                  >
                    Convert to text
                  </ToolButton>
                </div>
              </div>

              {!settings.consent && (
                <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                  <p className="font-semibold">Before you start</p>
                  <p className="mt-1">
                    To turn handwriting into text, your pen strokes (not your name
                    or camera) are sent to Google’s online handwriting recognition
                    service. If you are not comfortable with that, you can still
                    use the board for drawing, or use Type to edit below.
                  </p>
                  <button
                    type="button"
                    onClick={() => update({ consent: true })}
                    className="mt-3 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
                  >
                    Allow handwriting recognition
                  </button>
                </div>
              )}

              {target && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-300 bg-teal-50 p-3 text-sm text-teal-900">
                  <p>
                    Write the new word on the board. It will replace{' '}
                    <strong>“{target.word}”</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={cancelRewrite}
                    className="rounded-lg border border-teal-400 bg-white px-3 py-1.5 text-sm font-semibold text-teal-800 hover:bg-teal-100"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {recError && (
                <p
                  role="alert"
                  className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {recError}
                </p>
              )}

              <div
                ref={wrapRef}
                className="w-full overflow-hidden rounded-xl border border-slate-300"
                style={{ backgroundColor: paper.bg }}
              >
                <canvas
                  ref={canvasRef}
                  aria-label="Handwriting board. Write here with a pen, your finger or the mouse."
                  className="block touch-none select-none"
                  style={{ cursor: tool === 'erase' ? 'cell' : 'crosshair', touchAction: 'none' }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onContextMenu={(e) => e.preventDefault()}
                />
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Tip: write one word or line at a time, with the letters sitting on
                the solid line. Dark ink is waiting to be read; grey ink has already
                become text.
              </p>
            </div>

            {/* ------------------------- Text ------------------------- */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
                {!speaking ? (
                  <ToolButton
                    onClick={() => speakText(text, 0)}
                    disabled={!TTS || !text.trim()}
                    primary
                  >
                    Listen
                  </ToolButton>
                ) : (
                  <>
                    <ToolButton onClick={togglePause} primary>
                      {paused ? 'Resume' : 'Pause'}
                    </ToolButton>
                    <ToolButton onClick={stopSpeaking}>Stop</ToolButton>
                  </>
                )}

                <ToolButton onClick={addNewLine} disabled={!text || typing}>
                  New line
                </ToolButton>
                <ToolButton onClick={undoText} disabled={!history.length}>
                  Undo text
                </ToolButton>
                <ToolButton onClick={toggleTyping} active={typing}>
                  {typing ? 'Done typing' : 'Type to edit'}
                </ToolButton>

                <div className="ml-auto flex flex-wrap gap-2">
                  <ToolButton onClick={copyText} disabled={!text.trim()}>
                    {copied ? 'Copied' : 'Copy'}
                  </ToolButton>
                  <ToolButton onClick={downloadText} disabled={!text.trim()}>
                    Save as file
                  </ToolButton>
                  <ToolButton onClick={clearText} disabled={!text} danger>
                    {confirmClear ? 'Tap again to clear' : 'Clear text'}
                  </ToolButton>
                </div>
              </div>

              {/* Other readings of the last conversion */}
              {!typing && reading && reading.alternatives.length > 0 && (
                <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="mb-2 text-xs font-semibold text-slate-500">
                    Not quite right? It could also say:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {reading.alternatives.map((alt) => (
                      <button
                        key={alt}
                        type="button"
                        onClick={() => applyAlternative(alt)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 transition hover:border-teal-400 hover:bg-teal-50"
                      >
                        {alt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Word menu */}
              {!typing && selectedValid && (
                <div
                  className="border-b border-slate-200 bg-teal-50/60 px-4 py-4"
                  aria-live="polite"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-white px-3 py-1 text-base font-bold text-slate-900 ring-1 ring-slate-300">
                      {selectedWord}
                    </span>

                    {selectedMeta && (
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${selectedMeta.chip}`}
                      >
                        {selectedMeta.label}
                      </span>
                    )}

                    {selectedIssue && (
                      <p className="text-sm text-slate-700">{selectedIssue.message}</p>
                    )}
                  </div>

                  {chips.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {chips.map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => applyChip(chip)}
                          className="rounded-lg border border-teal-300 bg-white px-3 py-2 text-left text-sm font-semibold text-teal-900 transition hover:bg-teal-100"
                        >
                          {chip.label}
                          {chip.note && (
                            <span className="ml-2 text-xs font-normal text-slate-600">
                              {chip.note}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    <ToolButton
                      onClick={() => speakText(selectedWord, selected.start)}
                      disabled={!TTS}
                    >
                      Hear word
                    </ToolButton>
                    <ToolButton onClick={startRewrite}>Write it again</ToolButton>
                    <ToolButton onClick={deleteSelectedWord} danger>
                      Delete word
                    </ToolButton>
                    {selectedIssue && (
                      <ToolButton onClick={() => ignoreIssue(selectedIssue)}>Ignore</ToolButton>
                    )}
                    <ToolButton onClick={() => setSelected(null)}>Close</ToolButton>
                  </div>
                </div>
              )}

              <div
                className="min-h-[220px] px-6 py-6 sm:px-8"
                style={{ backgroundColor: paper.bg, color: paper.text }}
              >
                {typing ? (
                  <textarea
                    value={text}
                    onChange={handleTyped}
                    aria-label="Edit your text"
                    spellCheck
                    className="min-h-[200px] w-full resize-y rounded-xl border border-slate-300 bg-white/60 p-4 outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
                    style={{ ...typo, color: paper.text }}
                  />
                ) : text ? (
                  <div className="whitespace-pre-wrap break-words" style={typo}>
                    {textSegments}
                  </div>
                ) : (
                  <p className="opacity-60" style={typo}>
                    Your handwriting will appear here as text.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
                <p>
                  {wordCount} words
                  {issues.length > 0 && ` · ${issues.length} to check (underlined)`}
                  {!typing && text && ' · tap a word to fix it'}
                </p>
                <p aria-live="polite">
                  {saveState === 'saving' && 'Saving…'}
                  {saveState === 'saved' && 'Saved on this device'}
                  {saveState === 'error' && 'Could not save on this device'}
                </p>
              </div>
            </div>
          </section>

          {/* ------------------------- Settings ------------------------- */}
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-4">
            <div className="flex border-b border-slate-200 p-1.5">
              {[
                ['board', 'Board'],
                ['text', 'Text'],
                ['speech', 'Speech'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPanel(id)}
                  aria-pressed={panel === id}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    panel === id ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="max-h-[70vh] overflow-y-auto p-5">
              {panel === 'board' && (
                <div className="space-y-5">
                  <Toggle
                    label="Writing lines"
                    hint="Solid line to write on, dashed line for small letters."
                    checked={settings.ruled}
                    onChange={(v) => update({ ruled: v })}
                  />

                  <Slider
                    label="Lines on the board"
                    value={settings.rows}
                    min={2}
                    max={8}
                    step={1}
                    onChange={(v) => update({ rows: v })}
                  />
                  <Slider
                    label="Line height"
                    value={settings.rowHeight}
                    min={80}
                    max={160}
                    step={5}
                    format={(v) => `${v}px`}
                    onChange={(v) => update({ rowHeight: v })}
                  />
                  <Slider
                    label="Pen thickness"
                    value={settings.penWidth}
                    min={2}
                    max={10}
                    step={1}
                    onChange={(v) => update({ penWidth: v })}
                  />

                  <Toggle
                    label="Convert automatically"
                    hint="Turns your writing into text when you pause."
                    checked={settings.autoConvert}
                    onChange={(v) => update({ autoConvert: v })}
                  />

                  {settings.autoConvert && (
                    <Slider
                      label="Wait before converting"
                      value={settings.convertDelay}
                      min={0.8}
                      max={4}
                      step={0.2}
                      format={(v) => `${v.toFixed(1)} s`}
                      onChange={(v) => update({ convertDelay: v })}
                    />
                  )}

                  <Toggle
                    label="Capital letter at the start"
                    hint="Starts each new sentence with a capital."
                    checked={settings.autoCapital}
                    onChange={(v) => update({ autoCapital: v })}
                  />

                  <div>
                    <p className="mb-2 text-sm font-semibold text-slate-800">Paper colour</p>
                    <div className="grid grid-cols-3 gap-2">
                      {Object.entries(PAPERS).map(([id, p]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => update({ paper: id })}
                          aria-pressed={settings.paper === id}
                          className={`h-12 rounded-lg border text-sm font-bold transition ${
                            settings.paper === id
                              ? 'border-teal-600 ring-2 ring-teal-300'
                              : 'border-slate-300 hover:border-slate-400'
                          }`}
                          style={{ backgroundColor: p.bg, color: p.text }}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {settings.consent && (
                    <button
                      type="button"
                      onClick={() => update({ consent: false })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      Turn off handwriting recognition
                    </button>
                  )}
                </div>
              )}

              {panel === 'text' && (
                <div className="space-y-5">
                  <SelectField
                    label="Font"
                    value={settings.font}
                    onChange={(v) => update({ font: v })}
                    options={Object.entries(FONTS).map(([value, f]) => [value, f.label])}
                  />

                  <Slider
                    label="Text size"
                    value={settings.size}
                    min={16}
                    max={48}
                    step={1}
                    format={(v) => `${v}px`}
                    onChange={(v) => update({ size: v })}
                  />
                  <Slider
                    label="Line spacing"
                    value={settings.lineHeight}
                    min={1.3}
                    max={2.6}
                    step={0.1}
                    format={(v) => v.toFixed(1)}
                    onChange={(v) => update({ lineHeight: v })}
                  />
                  <Slider
                    label="Letter spacing"
                    value={settings.letterSpacing}
                    min={0}
                    max={0.2}
                    step={0.01}
                    format={(v) => `${v.toFixed(2)}em`}
                    onChange={(v) => update({ letterSpacing: v })}
                  />
                  <Slider
                    label="Word spacing"
                    value={settings.wordSpacing}
                    min={0}
                    max={0.5}
                    step={0.02}
                    format={(v) => `${v.toFixed(2)}em`}
                    onChange={(v) => update({ wordSpacing: v })}
                  />

                  <div className="space-y-4 border-t border-slate-200 pt-5">
                    <Toggle
                      label="Writing help"
                      hint="Underlines spelling slips, repeated words and capital letters."
                      checked={settings.writingHelp}
                      onChange={(v) => update({ writingHelp: v })}
                    />

                    {settings.writingHelp && (
                      <div className="space-y-3 border-l-2 border-slate-100 pl-4">
                        <Toggle
                          label="Look-alike words"
                          hint="their / there, your / you’re, than / then…"
                          checked={settings.lookAlikes}
                          onChange={(v) => update({ lookAlikes: v })}
                        />
                        {settings.lookAlikes && (
                          <Toggle
                            label="Include very common ones"
                            hint="to / too / two, was / saw, of / off…"
                            checked={settings.allLookAlikes}
                            onChange={(v) => update({ allLookAlikes: v })}
                          />
                        )}
                      </div>
                    )}

                    {fixableIssues.length > 0 && (
                      <button
                        type="button"
                        onClick={fixAll}
                        className="w-full rounded-lg bg-teal-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                      >
                        Fix {fixableIssues.length} for me
                      </button>
                    )}

                    {ignored.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setIgnored([])}
                        className="text-xs font-medium text-teal-700 hover:text-teal-800"
                      >
                        Show {ignored.length} ignored again
                      </button>
                    )}
                  </div>
                </div>
              )}

              {panel === 'speech' && (
                <div className="space-y-5">
                  {!TTS ? (
                    <p className="text-sm text-slate-500">
                      Your browser cannot read text aloud.
                    </p>
                  ) : (
                    <>
                      <SelectField
                        label="Voice"
                        value={settings.voiceURI}
                        onChange={(v) => update({ voiceURI: v })}
                        options={[
                          ['', 'Browser default'],
                          ...voiceOptions.map((v) => [v.voiceURI, `${v.name} (${v.lang})`]),
                        ]}
                      />

                      <Slider
                        label="Speed"
                        value={settings.speechRate}
                        min={0.5}
                        max={1.5}
                        step={0.05}
                        format={(v) => `${v.toFixed(2)}×`}
                        onChange={(v) => update({ speechRate: v })}
                      />

                      <p className="text-xs leading-5 text-slate-500">
                        The word being read is highlighted in yellow. Tap a word and
                        choose Hear word to hear just that word.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}

/* ------------------------------------------------------------------ */
/* SMALL COMPONENTS                                                    */
/* ------------------------------------------------------------------ */

function ToolButton({ children, onClick, disabled, primary, active, danger, title }) {
  let tone = 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
  if (primary) tone = 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800'
  if (active) tone = 'border-teal-400 bg-teal-50 text-teal-900 hover:bg-teal-100'
  if (danger) tone = 'border-red-200 bg-white text-red-700 hover:bg-red-50'

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-45 ${tone}`}
    >
      {children}
    </button>
  )
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
      />
      <span>
        <span className="block text-sm font-semibold text-slate-800">{label}</span>
        {hint && <span className="mt-0.5 block text-xs leading-5 text-slate-500">{hint}</span>}
      </span>
    </label>
  )
}

function SelectField({ label, value, onChange, options }) {
  const id = useId()

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-800">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </div>
  )
}

function Slider({ label, value, min, max, step, format, onChange }) {
  const id = useId()

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-semibold text-slate-800">
          {label}
        </label>
        <span className="text-xs text-slate-500">{format ? format(value) : value}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-teal-700"
      />
    </div>
  )
}