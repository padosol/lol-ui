/**
 * 표처럼 줄을 맞추는 격자의 칸이 고정인지 본다 — 넓은 화면(sm:) 격자의 칸이 모두 px 이거나 minmax(0,Nfr) 이어야 한다.
 * auto 칸은 내용 길이를 따라 너비가 바뀌어, 줄마다 다음 칸이 밀린다("1 데이터 / 11 데이터").
 */
export function wideGridTracks(className: string): string[] {
  const match = className.match(/(?:^|\s)sm:grid-cols-\[([^\]]+)\]/);
  return match ? match[1].split("_") : [];
}

export function isFixedTrack(track: string): boolean {
  return /^\d+px$/.test(track) || /^minmax\(0,[\d.]+fr\)$/.test(track);
}
