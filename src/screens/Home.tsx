import { QUESTIONS, WORDS } from '../config'
import { useAxes, useDraft, useIntro, useItems } from '../db'
import { newRecord } from '../lib'
import { useNav } from '../nav'
import { Btn, Row, Sub, Title } from '../ui'

/* ホーム：することは「経験を足す」1つ。あとは件数と、最初の10問の続きだけ（行き先はメニューにあるので、ここに写しを置かない） */
export default function Home() {
  const { go } = useNav()
  const items = useItems(), axes = useAxes(), dr = useDraft(), intro = useIntro()
  if (!items || !axes || !dr || !intro) return null
  const answered = QUESTIONS.filter(q => intro[q.key] !== undefined).length
  return (
    <div className="home">
      <Title>{items.length ? '思い出したことを、また１つ。' : '最初の経験を、１つ足してみましょう。'}</Title>
      <Sub>写真やスクショを１枚選び、その時の気持ちをタップするだけでも残せます。</Sub>
      {dr.draft
        ? <><Btn onClick={() => go({ name: 'record' })}>続きを書く</Btn><Sub>書きかけの記録があります。</Sub></>
        : <Btn onClick={() => newRecord(go, 'exp')}>経験を足す</Btn>}
      <p className="counts mt-8">経験 <b>{items.length}</b> 件　{WORDS.axis} <b>{axes.length}</b> 件</p>
      {answered < QUESTIONS.length
        ? <Row title="最初の10問" sub={answered ? 'あと ' + (QUESTIONS.length - answered) + ' 問。続きから答えられます' : 'タップで答える10問。自分の好みを先に書き留めておきます'} onClick={() => go({ name: 'intro' })} />
        : <Row title="思っている自分と、経験" sub="最初の10問の答えと、経験に付けた★を重ねて見る" onClick={() => go({ name: 'answers' })} />}
    </div>
  )
}
