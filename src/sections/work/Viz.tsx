import type { CSSProperties, JSX } from 'react'
import type { VizKind } from '../../data'

// The moving picture on a card's front. Each one is a few plain elements animated in CSS
// (styles/work-viz.css). The delays below only spread the animation out over the elements.
const SERVER_BARS = 10
const VOICE_BARS = 28
const TOKENS = ['The', ' server', ' picks', ' one', ' token', ' at', ' a', ' time', ',', ' then', ' the', ' next', '.']
const PIPELINE_STAGES = ['Test', 'Scan', 'Build', 'Push', 'Deploy']
const SUGGESTIONS = ['multithreading', 'multithreaded server', 'multithreading in c++']

const REQUESTS = [0.15, 0.5, 0.85]

const delay = (seconds: number) => ({ animationDelay: `${seconds}s` })
const times = (count: number) => Array.from({ length: count }, (_, i) => i)

// bars that rise and fall out of step, like the load on worker threads
function ServerViz() {
  return (
    <div className="viz server">
      {times(SERVER_BARS).map((i) => (
        <i key={i} style={delay(-i * 0.37)} />
      ))}
    </div>
  )
}

// a sound wave that moves from the middle outwards
function VoiceViz() {
  const middle = VOICE_BARS / 2
  return (
    <div className="viz voice">
      {times(VOICE_BARS).map((i) => (
        <i key={i} style={delay(-Math.abs(middle - i) * 0.09)} />
      ))}
    </div>
  )
}

// a small browser window with a pointer that clicks its three tiles in turn
function AgentViz() {
  return (
    <div className="viz agent">
      <div className="win">
        <u />
        <u />
        <u />
        <s />
        <s />
        <s />
        <em />
      </div>
      <b />
    </div>
  )
}

// a sentence that appears one token at a time
function TokensViz() {
  return (
    <div className="viz tokens">
      {TOKENS.map((token, i) => (
        <span key={i} style={delay(i * 0.42)}>
          {token}
        </span>
      ))}
      <b />
    </div>
  )
}

// the pipeline's stages lighting up one after the other
function PipelineViz() {
  return (
    <div className="viz pipeline">
      {PIPELINE_STAGES.map((stage, i) => (
        <div key={stage} style={delay(i * 1.1)}>
          <i />
          {stage}
        </div>
      ))}
    </div>
  )
}

// a search box being typed into, with suggestions dropping in under it
function SearchViz() {
  return (
    <div className="viz search">
      <div className="box">
        <span>multith</span>
      </div>
      {SUGGESTIONS.map((suggestion, i) => (
        <div className="hit" key={suggestion} style={delay(1.6 + i * 0.18)}>
          {suggestion}
        </div>
      ))}
    </div>
  )
}

// requests on one stretch of the way, spread out along it
function Requests({ route }: { route: string }) {
  return (
    <div className={route}>
      {REQUESTS.map((at) => (
        <i key={at} style={{ '--at': at } as CSSProperties} />
      ))}
    </div>
  )
}

// requests going through one gateway to two providers. The first provider fails.
function GatewayViz() {
  return (
    <div className="viz gateway">
      <Requests route="in" />
      <Requests route="route one" />
      <Requests route="route two" />
      <b>Gateway</b>
      <span className="one">Provider 1</span>
      <span className="two">Provider 2</span>
    </div>
  )
}

const PICTURES: Record<VizKind, () => JSX.Element> = {
  server: ServerViz,
  voice: VoiceViz,
  agent: AgentViz,
  tokens: TokensViz,
  pipeline: PipelineViz,
  search: SearchViz,
  gateway: GatewayViz,
}

// an unknown kind (say from saved content) shows the search picture
export function Viz({ kind }: { kind: VizKind }) {
  const Picture = PICTURES[kind] ?? SearchViz
  return <Picture />
}
