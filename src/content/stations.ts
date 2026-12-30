/** 첫 페이지의 구간 = 노선의 역. 노선 띠와 본문이 이 목록 하나만 본다. */
export interface StationDef {
  /** 구간 id. 앵커로도 쓴다. */
  id: string;
  /** 노선 띠에 보이는 역 이름 */
  name: string;
  /** 이 역부터 적용되는 노선 번호 */
  line: 2 | 3;
}

export const STATIONS: StationDef[] = [
  { id: 'start', name: '출발역', line: 2 },
  { id: 'lock', name: '잠금화면역', line: 2 },
  { id: 'alert', name: '하차알림역', line: 2 },
  { id: 'mytrain', name: '내열차역', line: 2 },
  { id: 'transfer', name: '환승역', line: 3 },
  { id: 'live', name: '실시간역', line: 3 },
  { id: 'watch', name: '손목역', line: 3 },
  { id: 'commute', name: '출퇴근역', line: 3 },
  { id: 'faq', name: '궁금한역', line: 3 },
  { id: 'end', name: '종점', line: 3 },
];

/** 환승이 일어나는 역의 순번 */
export const TRANSFER_INDEX = STATIONS.findIndex((s) => s.line === 3);
