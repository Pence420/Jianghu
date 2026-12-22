import { aftermath, endings, endingFor } from '../game/lastHeaven';
import type { RunMapState, StoryPage } from '../game/types';
import './chapter.css';

export function ChapterPage({ map, onTurn }: { map: RunMapState; onTurn: (second: boolean) => void }) {
  const free = map.ferry === 'freed',
    shattered = map.bell === 'broken';
  const ending = endings[endingFor(map)];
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
      'Take the summons',
      'Chapter III · Restore HP and carry your cultivation into the Vermilion Court.',
    ],
    arraignment: [
      'The price of a name',
      free
        ? 'The youngest girl from the ferry leads me through a dyer’s yard. The families have turned the silk loft into a safehouse. A court summons hangs on every door.'
        : 'At the archive I press the envoy’s seal into warm wax. The clerk unlocks the evidence room. Thirteen school uniforms hang inside, each still damp at the hem.',
      shattered
        ? 'A shard of bronze sewn into my sleeve grows warm. Through the paper screen I see Magistrate Yan sign a death warrant. The date is tomorrow.'
        : 'Min reads tomorrow’s date aloud from my death warrant. His lips stay still. He is speaking through the bronze at my belt.',
      'Answer the summons',
      shattered
        ? 'Bronze shards grant 8 shield at the start of each fight.'
        : 'Min lends you 1 Qi at the start of each fight.',
    ],
    testimony: [
      'The second copy',
      'The clerk pulls two sheets apart. On the first, thirteen children died at sea. On the second, the same children joined the court as witnesses. Their wages have been paid for ninety years.',
      free
        ? 'The families wait outside to hear the names. If I read them aloud, every sect in the valley will know where to find the children.'
        : 'The envoy offers to testify. He won’t say the names himself. “Once the court hears a name,” he says, “it knows where to knock.”',
      'Read the names aloud',
      'Expose Yan’s seal. Parry the first stroke to interrupt his ultimate.',
      'Wash the names away',
      'Protect the witnesses. Gain 24 shield against Yan. His seal will require two dodges.',
    ],
    sentence: [
      'The first hand',
      map.register === 'public'
        ? 'The gallery repeats every name until the ink runs off Yan’s seal. He dismisses the clerks. Their shadows stay seated.'
        : 'I rinse the last page in the tea bowl. Thirteen thumbprints bloom on my sleeves. Yan turns his seal face down so nobody can see what is moving underneath.',
      '“I was your age when I took this post,” he says. “One signature a year. In return, the thing beneath this city keeps sleeping.” He uncaps his brush. The bristles are sharpened steel.',
      'Enter the inner court',
      'One last stop before the duel.',
    ],
    verdict: [
      map.register === 'public' ? 'The witnesses' : 'The unwritten',
      map.register === 'public'
        ? free
          ? 'The families call the children home by name. Beyond the gate, thirteen pairs of wet shoes turn towards them.'
          : 'The envoy reads the warrant in the market. Before he reaches the end, every house on the street bears a red handprint.'
        : free
          ? 'The ferry leaves by moonlight with thirteen small passengers. Their parents count them twice. Nobody can remember what to call them.'
          : 'The envoy burns the last copy. He asks who I came here to find. For one terrible moment I cannot answer.',
      shattered
        ? 'I find my signature on the first warrant, dated ninety years ago. Under the floor, something taps out the rhythm of every breakthrough I have ever made.'
        : 'Min takes my hand. Under the floor, something takes his. “Teacher,” he whispers, “why does it know all your sword forms?”',
      'Lift the floorboards',
      'Chapter IV · Recover all HP and descend beneath the court.',
    ],
    descent: [
      'The school below',
      free
        ? 'Qiu’s daughters lower me through the floor on the old ferry rope. They know a dry pier and a way past the toll keeper.'
        : 'The envoy gives me his seal. “The vault is yours.” At the bottom of the stairs I see the families I left behind. They are still waiting to cross.',
      'Below the court the river hangs overhead. Beyond it, a school of black timber. An acolyte bows. His jaw stays bowed as he straightens.',
      'Step onto the river',
      shattered
        ? 'The broken bell cuts the last hit from each echo. Wounded disciples change shape and weaknesses.'
        : 'Min sings through the bronze. Start fights with 2 Qi. Wounded disciples change shape and weaknesses.',
    ],
    lesson: [
      'The first lesson',
      map.register === 'public'
        ? 'Up on the street the families are still calling the names I read in court. Every time they call, a mouth in the ceiling closes. Thirteen children have learned how to silence a god.'
        : 'A child presses a wet sleeve to my chest. The ink I washed away has dried into scales. When the ceiling begins to sing, the scales turn the sound aside.',
      shattered
        ? 'On the slate, Min’s crooked hand. “Teacher, you taught us the first thirteen forms. Who taught you the fourteenth?” The chalk is moving by itself.'
        : 'Min is standing at the slate. He draws my sword forms from memory, then joins their ends. Thirteen strokes make a rib cage. The last one is still growing.',
      'Trace the last stroke',
      map.register === 'public'
        ? 'The witnesses let you parry and interrupt Roll of the Drowned.'
        : 'Begin the boss duel with 28 shield. Roll of the Drowned must be dodged.',
    ],
    thread: [
      'A knot in the pulse',
      'I know the last stroke. My master Wen called it a breakthrough. Each time I crossed a realm, I drew it a little deeper into the mountain. Beneath my feet, a second heart tries to keep up.',
      shattered
        ? 'A thread of bronze runs from Min’s shadow into my wrist. In the shard I see him at nine, tying my sword knot. If I cut him loose, I will never hear his voice again.'
        : 'A thread joins Min’s throat to my wrist. “If you take me home,” he says, “something else gets to use my voice.” He puts the edge of my sword against the thread.',
      'Cut the thread',
      'Silence two voices. The choir’s first attack falls from four hits to two.',
      'Carry Min home',
      'Start with an Opening and 2 extra Qi. Face all four voices.',
    ],
    ebb: [
      map.thread === 'cut' ? 'The empty place' : 'Two sets of tracks',
      map.thread === 'cut'
        ? free
          ? 'The ferry takes twelve children home. On the empty thirteenth seat someone has tied a perfect sword knot.'
          : 'The envoy takes twelve children through the gate. I wait for the thirteenth until the river falls back into its bed.'
        : free
          ? 'Min runs up the pier to Qiu. Her daughters let go of the rope. It keeps climbing into the sky.'
          : 'I trade the envoy’s seal for thirteen passages. Min takes my hand. His footprints point back towards the school.',
      map.register === 'public'
        ? 'Across the valley, every witness speaks through the same mouth. “Cheonma.” The mountain opens an eyelid. I recognise the scar on it. I put it there yesterday, practising my first cut.'
        : 'The blank register fills with one name. Cheonma. My thirteen sword forms are the ribs of its new body. In the space where the heart should be, Wen has written my name.',
      'Climb the mountain',
      'Chapter V · Restore all HP. Take your techniques and your choices to the summit.',
    ],
    summit: [
      'Heaven has teeth',
      free
        ? 'The children on the ferry have grown old overnight. Qiu’s daughters bind my ribs. Through the cloth I can feel them counting the wrong number of bones.'
        : 'The envoy opens the last imperial cache. Inside are a thousand copies of my sword. Every one of them is warm. From the sealed gate far below I hear the scrape of oars.',
      'Snow falls upward. A row of white peaks folds over the sun. When they lift again, the villages on the far side are gone. The pilgrims kneel and pick splinters of roof tile from the snow.',
      'Enter the white road',
      free
        ? 'The ferry families grant 10 shield at the start of every fight.'
        : 'The envoy opens a treasure route at the second stop.',
    ],
    memory: [
      'The shape of a prayer',
      shattered
        ? 'I put a shard of bronze to my ear. Three heartbeats. Then a space the exact length of a fourth. Something is waiting for the bell to finish the prayer.'
        : 'The bell tolls four times from inside the mountain. On the last note I feel my lungs fill with the breath of everyone Qiu saved.',
      map.register === 'public'
        ? 'The names we read in court travel up the pass from mouth to mouth. Each name makes the thing above me flinch. The families have followed us all this way.'
        : 'I look for the names I washed away. The blank paper has hardened against my chest. No one in the valley will know when to answer the final roll call.',
      'Cross the teeth',
      shattered
        ? 'Bronze Lungs loses its fourth pulse.'
        : 'The bell grants 2 starting Qi. Watch for a fourth pulse.',
    ],
    fourteenth: [
      'The pupil at the gate',
      map.thread === 'carried'
        ? 'Min slips his hand into mine. Across the courtyard, a man in my robes makes the same gesture. A hundred pale hands push through his sleeve, each holding a smaller hand.'
        : 'I feel the little knot come loose. Across the courtyard a man kneels before thirteen empty desks. He is wearing my old teaching robes. Two of his voices are missing.',
      '“You left before the last lesson,” he says. He turns my practice sword over. On the hilt, beneath my name, a child has carved CHEONMA. I finally remember which side of the desk I sat on.',
      'Draw the first sword',
      (map.thread === 'carried'
        ? 'Start with an Opening and 2 extra Qi. Five voices. '
        : 'Three voices. ') +
        (map.register === 'public'
          ? 'Parry to interrupt the final roll call.'
          : 'Gain 30 shield. Dodge every voice.'),
    ],
    epilogue: [
      ending.title,
      aftermath(map),
      ending.text,
      'Close the chronicle',
      'Ending ' + ending.number + ' / VI · Record this ending in Run History.',
    ],
  };
  const [title, line1, line2, primary, hint, secondary, hint2] = pages[map.story!];
  return (
    <main
      className="chapter-paper"
      data-sky={map.chapter === 5}
      data-deep={map.chapter === 4}
      data-ward={map.chapter === 2}
      data-court={map.chapter === 3}
    >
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
          {map.chapter === 5 ? (
            <g>
              <circle cx="395" cy="398" r="212" />
              {Array.from({ length: 26 }, (_, i) => (
                <g key={i} transform={'rotate(' + (360 * i) / 26 + ' 395 398)'}>
                  <path d="M367 204Q265 96 340 42 Q311 126 419 199Z" />
                  <path d="M378 206 Q372 242 399 283 L412 210Z" fill="currentColor" />
                </g>
              ))}
              {map.story === 'epilogue' ? (
                <text x="395" y="450" fill="currentColor" fontSize="144" textAnchor="middle">
                  {ending.seal}
                </text>
              ) : (
                <g fill="currentColor">
                  <path d="M311 423L329 321 367 355 395 286 419 358 466 314 476 428 397 502Z" />
                  <path
                    fill="#0d1c22"
                    d="M332 383L390 404 363 414Z M451 383L398 404 424 414Z M364 434L429 432 395 475Z"
                  />
                </g>
              )}
            </g>
          ) : map.chapter === 4 ? (
            <g>
              {Array.from({ length: 13 }, (_, i) => (
                <g key={i} transform={'rotate(' + (i * 360) / 13 + ' 395 390)'}>
                  <path d="M338 335 Q240 278 282 172 Q310 92 215 78 C360 64 270 239 400 252 L421 360Z" />
                  <path d="M344 308 Q279 245 296 187" fill="none" stroke="currentColor" strokeWidth="3" />
                  <circle cx="315" cy="242" r="6" fill="currentColor" />
                </g>
              ))}
              <circle cx="395" cy="390" r="139" />
              <path d="M261 377Q395 256 529 377Q401 505 261 377" fill="currentColor" />
              <circle cx="395" cy="380" r="58" />
              <ellipse cx="395" cy="380" rx="9" ry="44" fill="currentColor" />
              <path d="M360 492Q229 605 268 685 L473 684 Q539 556 427 470Z" />
              <path d="M322 583Q395 620 471 573L434 614H355Z" fill="currentColor" />
            </g>
          ) : map.chapter === 3 ? (
            <g>
              <path d="M24 274 Q233 336 396 180 Q558 336 770 274 L662 354 H131Z M125 376H666L619 411H161Z M177 401H234V620H177Z M556 401H613V620H556Z" />
              <path d="M282 492Q398 367 510 492 Q398 617 282 492Z" />
              <circle cx="396" cy="492" r="44" fill="currentColor" />
              <ellipse cx="396" cy="492" rx="9" ry="43" />
              {Array.from({ length: 13 }, (_, i) => (
                <path key={i} d={`M${165 + i * 37} 279V392`} stroke="currentColor" strokeWidth="2" />
              ))}
            </g>
          ) : map.chapter === 2 ? (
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
          卷{' '}
          {map.chapter === 5
            ? map.story === 'epilogue'
              ? '終　 /　Ending ' + ending.number + '　 ·　 VI'
              : '五　 /　V　 Heaven Has Teeth'
            : map.chapter === 4
              ? '四　 /　IV　 The Drowned Register'
              : map.chapter === 3
                ? '三　 /　III　 The Vermilion Court'
                : map.chapter === 2
                  ? '二　 /　II　 The Hollow Bell'
                  : '一　 /　I　 Tidefall Harbor'}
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
