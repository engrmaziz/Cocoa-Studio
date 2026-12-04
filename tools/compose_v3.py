# "Cocoa Studio — Slow Pour": an original romantic waltz-less ballad for piano and strings (D major, 66 bpm).
# Written as MIDI here, rendered with FluidSynth + FluidR3_GM (MIT licence). usage: compose_v3.py out.mid
import sys, random, mido
random.seed(11)
TPB = 480; BPM = 66
mid = mido.MidiFile(ticks_per_beat=TPB)
def track(name, ch, prog, vol):
    t = mido.MidiTrack(); mid.tracks.append(t)
    t.append(mido.MetaMessage('track_name', name=name, time=0))
    t.append(mido.Message('program_change', channel=ch, program=prog, time=0))
    t.append(mido.Message('control_change', channel=ch, control=7, value=vol, time=0))
    t.append(mido.Message('control_change', channel=ch, control=91, value=70, time=0))   # reverb send
    return t
ev = {}   # track -> list of (tick, msg)
def add(t, tick, msg): ev.setdefault(id(t), (t, []))[1].append((max(0, int(tick)), msg))
def note(t, ch, beat, dur, n, vel):
    j = random.uniform(-12, 12)
    add(t, beat * TPB + j, mido.Message('note_on', channel=ch, note=n, velocity=max(1, min(127, int(vel))), time=0))
    add(t, (beat + dur) * TPB + j - 10, mido.Message('note_off', channel=ch, note=n, velocity=0, time=0))
def cc(t, ch, beat, c, v): add(t, beat * TPB, mido.Message('control_change', channel=ch, control=c, value=int(v), time=0))
meta = mido.MidiTrack(); mid.tracks.append(meta); meta.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM), time=0))
PNO = track('Piano', 0, 0, 108); STR = track('Strings', 1, 49, 78); CEL = track('Cello', 2, 42, 72); VLN = track('Violin', 3, 40, 64)
# chord per bar: (bass root midi, chord tones for arpeggio / pad)
D, E, Fs, G, A, B, Cs = 50, 52, 54, 55, 57, 59, 61
CH = [  # root, voicing (pad), arp tones (relative to root octave)
 (D,  [62, 66, 69, 73]), (B - 12, [59, 62, 66, 69]), (G - 12, [59, 62, 66, 67]), (A - 12, [57, 61, 64, 67]),
 (Fs - 12, [62, 66, 69, 73]), (G - 12, [59, 62, 66, 71]), (E - 12, [59, 62, 67, 71]), (A - 12, [57, 62, 64, 67]),
 (B - 12, [59, 62, 66, 73]), (Fs - 12, [57, 61, 64, 66]), (G - 12, [59, 62, 66, 69]), (Fs - 12, [62, 66, 69, 74]),
 (E - 12, [62, 64, 67, 71]), (A - 12, [61, 64, 66, 69]), (A - 12, [59, 62, 64, 67]), (D - 12, [62, 66, 69, 76]),
 (D - 12, [62, 66, 69, 76]),
]
MEL = [  # (bar, beat-in-bar, dur, note)
 (0, 0, 2, 78), (0, 2, 1, 76), (0, 3, 1, 74),
 (1, 0, 3, 78), (1, 3, 1, 81),
 (2, 0, 2, 83), (2, 2, 1, 81), (2, 3, 1, 79),
 (3, 0, 3.5, 76),
 (4, 0, 1.5, 78), (4, 1.5, .5, 79), (4, 2, 2, 81),
 (5, 0, 2, 86), (5, 2, 1, 83), (5, 3, 1, 81),
 (6, 0, 2, 79), (6, 2, 1, 78), (6, 3, 1, 76),
 (7, 0, 3, 76), (7, 3, 1, 69),
 (8, 0, 1, 74), (8, 1, 1, 78), (8, 2, 2, 83),
 (9, 0, 3, 81), (9, 3, 1, 85),
 (10, 0, 2, 86), (10, 2, 1, 83), (10, 3, 1, 79),
 (11, 0, 3, 81), (11, 3, 1, 78),
 (12, 0, 1.5, 79), (12, 1.5, .5, 78), (12, 2, 2, 76),
 (13, 0, 1, 78), (13, 1, 1, 79), (13, 2, 2, 81),
 (14, 0, 2, 83), (14, 2, 1, 81), (14, 3, 1, 79),
 (15, 0, 4, 78), (16, 0, 4, 74),
]
NB = len(CH)
for bar, (root, pad) in enumerate(CH):
    b0 = bar * 4; last = bar >= NB - 2
    # sustain pedal per bar (lift just before the change)
    cc(PNO, 0, b0 + 0.02, 64, 0); cc(PNO, 0, b0 + 0.08, 64, 100)
    if bar == NB - 1:
        note(PNO, 0, b0, 6, root, 52); note(PNO, 0, b0, 6, root + 12, 44)
        for k, n in enumerate([pad[0], pad[1], pad[2], pad[3] + 12]): note(PNO, 0, b0 + 0.35 * k, 6 - 0.35 * k, n, 40 - 3 * k)
        continue
    arp = [root, root + 7, root + 12, pad[1], pad[2], pad[1], root + 12, root + 7]
    for k, n in enumerate(arp):
        rit = 1.0
        vel = 50 + (8 if k == 0 else 0) + 4 * (k in (3, 4)) + random.randint(-4, 4) + (6 if 8 <= bar < 15 else 0)
        note(PNO, 0, b0 + k * 0.5, 0.9, n, vel)
    # strings: enter softly at bar 4, bloom from bar 8, warm cello line from bar 8
    if bar >= 4:
        for n in pad: note(STR, 1, b0, 4.02, n - 12 if n > 70 else n, 52 if bar < 8 else 64)
    if bar >= 8: note(CEL, 2, b0, 4.0, root, 60)
    if 8 <= bar < 15 and bar % 2 == 0: note(VLN, 3, b0 + 1, 3.0, pad[3] + 12, 46)
# strings swell (expression)
for i in range(0, NB * 8):
    b = i * 0.5; bar = b / 4
    e = 60 if bar < 4 else (60 + (bar - 4) * 8 if bar < 8 else 100 if bar < 15 else max(40, 100 - (bar - 15) * 30))
    cc(STR, 1, b, 11, min(110, e)); cc(CEL, 2, b, 11, min(110, e)); cc(VLN, 3, b, 11, min(100, e))
for bar, bt, dur, n in MEL:
    v = 70 + (8 if bt == 0 else 0) + (8 if 8 <= bar < 15 else 0) + random.randint(-3, 3)
    note(PNO, 0, bar * 4 + bt, dur * 0.97, n, v)
    if 8 <= bar < 15: note(PNO, 0, bar * 4 + bt, dur * 0.97, n - 12, v - 22)   # octave doubling in the second verse
cc(PNO, 0, NB * 4 + 3, 64, 0)
for tid, (t, lst) in ev.items():
    lst.sort(key=lambda x: (x[0], 0 if x[1].type == 'note_off' else 1)); cur = 0
    for tick, m in lst: t.append(m.copy(time=tick - cur)); cur = tick
    t.append(mido.MetaMessage('end_of_track', time=TPB * 8))
mid.save(sys.argv[1]); print("bars", NB, "secs", NB * 4 * 60 / BPM)
