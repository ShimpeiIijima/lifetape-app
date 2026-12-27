/* 年ごとの音楽（たたき台）。書き方： [年, "曲名", "歌手", "SpotifyのトラックID"]
   行を足す・消す・入れ替えるだけで「音楽から思い出す」に反映される。IDを "" にすると題名だけを出す。
   IDは 2026-12-27 に Spotify の公式の問い合わせ（oEmbed）で曲名が一致することを確かめた。音が鳴るかは実機で確かめる。
   この一覧は試作用に選んだもので、ヒットの順位を表すものではない。 */
export const SONGS: [number, string, string, string][] = [
  [1978, "UFO", "ピンク・レディー", "5Yh4N7a61L8ZQU4HxoDEqY"],
  [1979, "いとしのエリー", "サザンオールスターズ", "0donbyfoyQuz1Y5N9dhkxr"],
  [1980, "ランナウェイ", "シャネルズ", "66wmDGxWeh1eJrVQ3kkq1g"],
  [1981, "ルビーの指環", "寺尾聰", "0d44Njo4glyy97W6AvvMLT"],
  [1982, "赤いスイートピー", "松田聖子", "4gqdymLEhW4QrtFqUGisI4"],
  [1983, "初恋", "村下孝蔵", "32D7tPfIlyOdOFpHh0AxWA"],
  [1984, "涙のリクエスト", "チェッカーズ", "51WNIpYsAdlNedxgAjwyeI"],
  [1985, "ミ・アモーレ", "中森明菜", "3xrEmo0j6faj2PpPrpqOrO"],
  [1986, "My Revolution", "渡辺美里", "6iyxSBlA7rAiylJLO25Kt6"],
  [1987, "Get Wild", "TM NETWORK", "5CwhBU7eqQgkOVMnRNuzzT"],
  [1988, "TRAIN-TRAIN", "THE BLUE HEARTS", "782k46N05SHaRJwpwZuKc1"],
  [1989, "Diamonds", "プリンセス プリンセス", "0NRsujbnesrVJgSogI3kg5"],
  [1990, "浪漫飛行", "米米CLUB", "4lPEdvGVptFXUMk8DKMLnF"],
  [1991, "ラブ・ストーリーは突然に", "小田和正", "6wiDIzmEONEVnMPiJu3Xoa"],
  [1992, "悲しみは雪のように", "浜田省吾", "4RBDca51dVTUvt0y6Up2iE"],
  [1993, "負けないで", "ZARD", "7og9wvfr4puwj0WtowXStj"],
  [1994, "innocent world", "Mr.Children", "2BJdsyqP0IfOt0GR2a6zJl"],
  [1995, "ロビンソン", "スピッツ", "0sVnyL71jTOuMt9TZ59bws"],
  [1996, "DEPARTURES", "globe", "6c5LXb272tTTvZVyfPGAgO"],
  [1997, "PRIDE", "今井美樹", "0zXpqRCjy8Ye7mGnC1H0vR"],
  [1998, "誘惑", "GLAY", "0L6C3KT0px6Opk6LR2iaCQ"],
  [1999, "First Love", "宇多田ヒカル", "39HrUxcvKF3jtLz7fUDWXc"],
  [2000, "桜坂", "福山雅治", "75WKINePeVTeiINVjuGfQN"],
  [2001, "天体観測", "BUMP OF CHICKEN", "3hRRYgBeunE3PTmnzATTS0"],
  [2002, "ワダツミの木", "元ちとせ", "20EPdYHB7krC9Yvfy4CHDY"],
  [2003, "さくら（独唱）", "森山直太朗", "71skLB279PiwQI09gKRr2W"],
  [2004, "瞳をとじて", "平井堅", "2hxE4LWxgTLgPmDvBWxtPd"],
  [2005, "粉雪", "レミオロメン", "0ENNwdfRzyQjqVCZqfrGsE"],
]
