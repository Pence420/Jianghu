import type { RunMapState, StoryPage } from '../game/types';
import './chapter.css';

export function ChapterPage({ map, onTurn }: { map: RunMapState; onTurn: (second: boolean) => void }) {
  const free = map.ferry === 'freed',
    shattered = map.bell === 'broken';
  const pages: Record<StoryPage, [string, string, string, string, string?, string?, string?]> = {
    arrival: [
      'The missing class',
      'I taught thirteen children the sword. On the seventh morning of the rains, all thirteen vanished.',
      'Today a practice blade washed up at Tidefall. My name was scratched into the hilt in Min’s crooked hand. I buried that boy last spring.',
      'Follow the river',
      'Find the Tide Sovereign, then climb to Silver Moon.',
    ],
    ferry: [
      'The last crossing',
      'A ferry strains against the floodgate. The refugees have made room for one more child. In the stern, a man in the silver sash is burning a bundle of orders.',
      'One stroke can cut the mooring or drop the gate. There is no time for both.',
      'Cut the rope',
      'The families escape. A healer will shelter you in the next valley.',
      'Lower the gate',
      'Catch the envoy. His seal opens the temple archive, but the families stay behind.',
    ],
    orders: [
      'The second seal',
      'The Sovereign sinks to his knees. “I scuttled the transports. Ask who chained the far bank.”',
      'He drops a length of chain. In each link, hammered by a different hand, the same crescent moon. The master of Silver Moon is waiting at the pass.',
      'Climb to Silver Moon',
      'Recover 45% of maximum HP before the ascent.',
    ],
    manifest: [
      'Passenger no. 14',
      'Behind the master’s altar lies a list of the drowned. All thirteen pupils are here. Below the thirteenth name, in ink still wet, is mine.',
      'LIN FENG  ·  Age nine  ·  Delivered alive to the House of the Hollow Bell.',
      'Cross the pass',
      'Chapter II · Restore HP and keep your techniques, gear and cultivation.',
    ],
    ward: [
      'The ward of lost years',
      free
        ? 'Healer Qiu recognises the knot on my sword. Her daughters were on the ferry. She offers a bed in the infirmary.'
        : 'With the envoy’s seal I can search the archives. The watch captain reads the orders and quietly calls off one of his men.',
      'Qiu treats soldiers who have forgotten their families. Two strangers tell me about the same pear tree, the same broken swing, the same scar on their mother’s thumb.',
      'Enter the ward',
      free
        ? 'The infirmary offers a free rest.'
        : 'The archive holds a relic. One fewer guard will stand at Confession.',
    ],
    echo: [
      'Roll call',
      'At dusk, Abbot Shen reads the names of the dead. Each time a soldier stands up and answers. Then Shen calls Min.',
      '“Present, Teacher.” The voice comes from inside my ribs. On the paper wall the abbot’s shadow keeps counting, long fingers unfolding where his face should be.',
      'Follow the shadow',
    ],
    bell: [
      'A borrowed voice',
      'Qiu presses my palm to the bronze. “If I can separate the memories, your pupils might come home.”',
      'A boy on the other side whispers a word only Min knew. Then the bell whispers it again, practising his accent.',
      'Shatter the bell',
      'Silence Shen’s returning cut. The voices inside may be lost.',
      'Give Qiu the bell',
      'Keep the voices alive. Gain 2 starting Qi, but Shen can use his echo.',
    ],
    aftermath: [
      shattered ? 'A quiet morning' : 'The fourteenth bed',
      free
        ? 'At dawn, the ferry families come for the soldiers. For the first time in years they recognise each other.'
        : 'I nail the orders to the temple gate. By dawn the names of both sects have been copied on every door in the valley.',
      shattered
        ? 'Qiu sweeps up the bronze. For one breath the valley is silent. Then thirteen small shadows bow to me. I am standing alone.'
        : 'Qiu draws a voice out of the bronze. Min opens his eyes in the fourteenth bed. Before I can take his hand, he asks me why my shadow is still inside the bell.',
      'Close the chronicle',
      'End of Chapter II · Record this ending in your run history.',
    ],
  };
  const [title, line1, line2, primary, hint, secondary, hint2] = pages[map.story!];
  return (
    <main className="chapter-paper" data-ward={map.chapter === 2}>
      <svg viewBox="0 0 800 900" aria-hidden="true">
        <circle cx="395" cy="400" r="292" fill="currentColor" opacity=".8" />
        {[300, 323].map((r) => (
          <circle
            key={r}
            cx="395"
            cy="400"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeDasharray="540 20 60 140"
          />
        ))}
        <g fill="#0d1c22">
          {map.chapter === 2 ? (
            <>
              <path d="M371 0h45v190h-45z M241 512 Q278 475 282 305 Q287 195 393 163 Q502 197 505 305 Q515 475 550 512 Q396 552 241 512Z" />
              <circle cx="394" cy="521" r="37" />
              <path
                d="M272 342Q394 372 520 342M258 467Q394 502 529 467M248 485Q394 521 541 485M394 252l44 60 -44 88 -44 -88Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
              />
              {Array.from({ length: 9 }, (_, i) => (
                <path
                  key={i}
                  d={`M${310 + i * 20} 517q${i * 13 - 60} 100 -20 280`}
                  fill="none"
                  stroke="#0d1c22"
                  strokeWidth={(i % 4) + 1}
                />
              ))}
            </>
          ) : (
            <path
              d="M175 542Q362 603 628 503L578 586L245 601Z M375 197h8v374h-8z M354 248Q236 370 233 516L361 495Z M399 222Q576 376 544 489L397 508Z M398 344L542 396 398 352Z"
              fillRule="evenodd"
            />
          )}
          <path d="M0 622Q214 595 462 620T800 600V900H0Z" />
          {Array.from({ length: 22 }, (_, i) => (
            <path
              key={i}
              d={`M${(i * 83) % 540} ${600 + i * 8}l${(i * 107) % 350} -5 -113 8Z`}
              fill="currentColor"
              opacity=".53"
            />
          ))}
        </g>
      </svg>
      <article>
        <small>
          卷 {map.chapter === 2 ? '二　 /　II　 The Hollow Bell' : '一　 /　I　 Tidefall Harbor'}
        </small>
        <h1>{title}</h1>
        <p>{line1}</p>
        <p>{line2}</p>
        <button autoFocus onClick={() => onTurn(false)}>
          {primary} ↗{hint && <span>{hint}</span>}
        </button>
        {secondary && (
          <button onClick={() => onTurn(true)}>
            {secondary} ↗<span>{hint2}</span>
          </button>
        )}
      </article>
    </main>
  );
}
