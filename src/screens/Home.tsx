import { CUE, WORDS } from '../config'
import { useAxes, useDraft, useItems } from '../db'
import { editRecord, newRecord, titleOf } from '../lib'
import { useNav } from '../nav'
import { Btn, Eyebrow, Head, Row, Sub, Title } from '../ui'

export default function Home() {
  const { go } = useNav()
  const items = useItems(), axes = useAxes(), dr = useDraft()
  if (!items || !axes || !dr) return null
  const n = items.length, undone = items.filter(x => !x.good && !x.hard && !x.feelings?.length)
  const remember: [string, () => void] = ['＋ 経験を足す', () => newRecord(go, 'exp')]
  // その時の「次の一歩」を１つだけ出す（どの経験を比べるか、何を書くかは本人が決める）
  let next: [string, string, () => void]
  if (dr.draft) next = ['書きかけの記録があります', '続きを書く', () => go({ name: 'record' })]
  else if (!n) next = ['写真やスクショを１枚選んで、最初の経験を足してみましょう', ...remember]
  else if (undone.length) next = ['「' + titleOf(undone[0]) + '」の、その時の気持ちを選んでみましょう', '気持ちを足す', () => editRecord(go, undone[0].id)]
  else if (n < 2) next = ['もう１つ経験を記録すると、２つを並べて読めます', ...remember]
  else if (!axes.length) next = ['経験が ' + n + ' つたまりました。２つを並べて、共通点を探してみましょう', '２つを並べてみる', () => go({ name: 'choose' })]
  else next = ['思い出したことがあれば、また１つ足してみましょう', ...remember]
  return (
    <>
      <Eyebrow>LIFETAPE　/　HOME</Eyebrow>
      <Title>次の一歩</Title>
      <div className="glass p-5">
        <p className="font-bold leading-relaxed">{next[0]}</p>
        <Btn onClick={next[2]}>{next[1]}</Btn>
      </div>
      <Head>ほかにできること</Head>
      {next[1] !== remember[0] ? <Row title="＋ 経験を足す" sub="写真やスクショ、その時の気持ち、一言で記録する" onClick={() => newRecord(go, 'exp')} /> : null}
      {CUE === 'music' ? <Row title="♪ 音楽から思い出す" sub="あの頃の音楽を聴いて、経験を記録する" onClick={() => go({ name: 'cue' })} /> : null}
      {n >= 2 && next[1] !== '２つを並べてみる' ? <Row title="２つを並べてみる" sub="全部の経験から２つ選び、共通点を自分で書く" onClick={() => go({ name: 'choose' })} /> : null}
      {n ? <Row title="見返す" sub={n + ' つの経験が、年代のアルバムに入っています'} onClick={() => go({ name: 'review' })} /> : null}
      {axes.length ? <Row title={WORDS.axis} sub={axes.length + ' つの言葉'} onClick={() => go({ name: 'axes' })} /> : null}
      <Sub>順番も回数も自由です。思い出すだけの日があっても構いません。</Sub>
    </>
  )
}
