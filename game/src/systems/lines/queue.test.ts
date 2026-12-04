import { describe, expect, it } from 'vitest';
import type { BubbleStyle } from '../../scenes/GameScene';
import { NPC_WAIT, QUEUE_CAP, SpeechQueue, tapStep, type SayReq } from './queue';

const R = (ch: SayReq['ch'], style: BubbleStyle, text: string, extra: Partial<SayReq> = {}): SayReq => ({
  ch,
  style,
  text,
  dur: 3,
  ...extra,
});
const B = (...s: BubbleStyle[]) => s.map((style) => ({ style }));

describe('konuşma kuyruğu: admitBubble tek otorite', () => {
  it('toplam 3 balon: dördüncü düşman lafı düşer', () => {
    const q = new SpeechQueue();
    q.offer(R('bark', 'enemy', 'd'), 0);
    expect(q.step(0, B('boss', 'hero', 'npc'))).toEqual([]);
    expect(q.dropped).toBe(1);
  });
  it('aynı adımda kabul edilen balon sonraki kararda sayılır', () => {
    const q = new SpeechQueue();
    q.offer(R('bark', 'enemy', 'e1'), 0);
    q.offer(R('bark', 'enemy', 'e2'), 0);
    q.offer(R('bark', 'enemy', 'e3'), 0);
    // boss sahnedeyken düşman en çok 1: her yeni düşman balonu kendi sınıfının eskisini düşürür, hepsi "söylenir"
    expect(q.step(0, B('boss', 'hero')).map((r) => r.text)).toEqual(['e1', 'e2', 'e3']);
  });
  it('kahraman balonu doluyken NPC: düşük öncelik yeri bulamazsa npc bekler, NPC_WAIT sonra düşer', () => {
    const q = new SpeechQueue(),
      full = B('boss', 'hero', 'npc');
    q.offer(R('npc', 'npc', 'murat'), 0);
    // npc kendi sınıfının eskisini düşürür → kabul
    expect(q.step(0, full).map((r) => r.text)).toEqual(['murat']);
    const q2 = new SpeechQueue();
    q2.offer(R('npc', 'npc', 'murat'), 0);
    // ekran boss + 2 kahraman gibi yeri olmayan bir durum: ok=false
    const blocked = B('boss', 'hero', 'hero');
    expect(q2.step(0.5, blocked)).toEqual([]);
    expect(q2.size).toBe(1);
    expect(q2.step(NPC_WAIT + 0.1, blocked)).toEqual([]);
    expect(q2.size).toBe(0);
  });
  it('bossLead sıralı: öncekinin süresi dolmadan ikincisi çıkmaz, sonra çıkar', () => {
    const q = new SpeechQueue();
    q.offer(R('bossLead', 'enemy', 'a', { dur: 2 }), 0);
    q.offer(R('bossLead', 'enemy', 'b', { dur: 2 }), 0);
    expect(q.step(0, []).map((r) => r.text)).toEqual(['a']);
    expect(q.step(1, []).map((r) => r.text)).toEqual([]);
    expect(q.step(2, []).map((r) => r.text)).toEqual(['b']);
  });
  it('böcek boss konuşurken susar; ortam lafı düşman balonu varken açılmaz', () => {
    const q = new SpeechQueue();
    q.offer(R('bark', 'enemy', 'bug', { bug: true }), 0);
    q.offer(R('bark', 'enemy', 'amb', { ambient: true }), 0);
    expect(q.step(0, B('boss')).map((r) => r.text)).toEqual(['amb']);
    q.offer(R('bark', 'enemy', 'amb', { ambient: true }), 1);
    expect(q.step(1, B('enemy'))).toEqual([]);
    q.offer(R('bark', 'enemy', 'amb', { ambient: true }), 2);
    expect(q.step(2, []).map((r) => r.text)).toEqual(['amb']);
  });
  it('balon dışı kanallar (bossIntro, hub, cut, ui) admitBubble’a takılmaz', () => {
    const q = new SpeechQueue();
    for (const ch of ['bossIntro', 'hub', 'cut', 'ui'] as const) q.offer(R(ch, 'npc', ch), 0);
    expect(q.step(0, B('boss', 'hero', 'npc')).length).toBe(4);
  });
  it('kanal başına en çok QUEUE_CAP bekleyen (eskisi düşer)', () => {
    const q = new SpeechQueue();
    for (let i = 0; i < QUEUE_CAP + 2; i++) q.offer(R('bossLead', 'enemy', `l${i}`), 0);
    expect(q.size).toBe(QUEUE_CAP);
    expect(q.step(0, []).map((r) => r.text)).toEqual(['l2']);
  });
});

describe('dokunuş', () => {
  it('ilk dokunuş daktiloyu bitirir, sonra ilerletir', () => {
    expect(tapStep(false)).toBe('finish');
    expect(tapStep(true)).toBe('advance');
  });
});
