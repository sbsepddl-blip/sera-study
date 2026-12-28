/* 🦄 서연이 유니콘 공부 — 1~4주차 맞춤 진도표 데이터 */
(function () {
  'use strict';

  const NUM_NATIVE = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열',
    '열하나', '열둘', '열셋', '열넷', '열다섯', '열여섯', '열일곱', '열여덟', '열아홉', '스물'];
  const NUM_SINO = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구', '십',
    '십일', '십이', '십삼', '십사', '십오', '십육', '십칠', '십팔', '십구', '이십'];

  // 넘버블럭스 느낌 1~10 고유 색
  const NUM_COLORS = {
    1: '#EF4444', 2: '#F97316', 3: '#FACC15', 4: '#22C55E', 5: '#38BDF8',
    6: '#6366F1', 7: '#8B5CF6', 8: '#D946EF', 9: '#FB7185', 10: '#7C3AED'
  };
  const PILLAR_COLOR = '#7C3AED';

  // 보라 유니콘 스티커 20종 + 왕관 유니콘
  const STICKERS = [
    { id: 's1', emoji: '🦄', name: '무지개 유니콘' },
    { id: 's2', emoji: '🌈', name: '무지개' },
    { id: 's3', emoji: '⭐', name: '반짝 별' },
    { id: 's4', emoji: '💜', name: '보라 하트' },
    { id: 's5', emoji: '🧁', name: '컵케이크' },
    { id: 's6', emoji: '🍓', name: '딸기' },
    { id: 's7', emoji: '🦋', name: '나비' },
    { id: 's8', emoji: '🌸', name: '벚꽃' },
    { id: 's9', emoji: '🎀', name: '리본' },
    { id: 's10', emoji: '🐰', name: '토끼' },
    { id: 's11', emoji: '🐱', name: '고양이' },
    { id: 's12', emoji: '🐻', name: '곰돌이' },
    { id: 's13', emoji: '🦊', name: '여우' },
    { id: 's14', emoji: '🐼', name: '판다' },
    { id: 's15', emoji: '🍭', name: '사탕' },
    { id: 's16', emoji: '🎈', name: '풍선' },
    { id: 's17', emoji: '🌙', name: '달님' },
    { id: 's18', emoji: '☁️', name: '구름' },
    { id: 's19', emoji: '✨', name: '반짝이' },
    { id: 's20', emoji: '👑', name: '작은 왕관' }
  ];
  const CROWN_STICKER = { id: 'crown', emoji: '🦄', name: '왕관 유니콘', crown: true };

  // 공용 단어 사전 (영어)
  const WORDS = {
    hello: { word: 'hello', ko: '안녕!', emoji: '👋' },
    bye: { word: 'bye', ko: '잘 가!', emoji: '🙋' },
    hi: { word: 'hi', ko: '안녕!', emoji: '🙌' },
    apple: { word: 'apple', ko: '사과', emoji: '🍎' },
    bear: { word: 'bear', ko: '곰', emoji: '🐻' },
    cat: { word: 'cat', ko: '고양이', emoji: '🐱' },
    dog: { word: 'dog', ko: '강아지', emoji: '🐶' },
    fish: { word: 'fish', ko: '물고기', emoji: '🐟' },
    duck: { word: 'duck', ko: '오리', emoji: '🦆' },
    pig: { word: 'pig', ko: '돼지', emoji: '🐷' },
    egg: { word: 'egg', ko: '달걀', emoji: '🥚' },
    goat: { word: 'goat', ko: '염소', emoji: '🐐' },
    hat: { word: 'hat', ko: '모자', emoji: '🎩' },
    igloo: { word: 'igloo', ko: '이글루', emoji: '🧊' },
    jelly: { word: 'jelly', ko: '젤리', emoji: '🍮' },
    kite: { word: 'kite', ko: '연', emoji: '🪁' },
    lion: { word: 'lion', ko: '사자', emoji: '🦁' },
    banana: { word: 'banana', ko: '바나나', emoji: '🍌' },
    grape: { word: 'grape', ko: '포도', emoji: '🍇' },
    orange: { word: 'orange', ko: '오렌지', emoji: '🍊' },
    red: { word: 'red', ko: '빨강', emoji: '🔴' },
    blue: { word: 'blue', ko: '파랑', emoji: '🔵' },
    yellow: { word: 'yellow', ko: '노랑', emoji: '🟡' },
    green: { word: 'green', ko: '초록', emoji: '🟢' },
    moon: { word: 'moon', ko: '달', emoji: '🌙' },
    nose: { word: 'nose', ko: '코', emoji: '👃' },
    octopus: { word: 'octopus', ko: '문어', emoji: '🐙' }
  };
  const W1_QUIZ = ['apple', 'bear', 'cat', 'dog', 'hello', 'bye'];
  const W2_QUIZ = ['cat', 'dog', 'fish', 'duck', 'pig', 'bear'];
  const W3_QUIZ = ['apple', 'banana', 'grape', 'orange', 'red', 'blue', 'yellow', 'green'];
  const W4_QUIZ = (function () {
    const set = [];
    [W1_QUIZ, W2_QUIZ, W3_QUIZ].forEach((a) => a.forEach((w) => { if (!set.includes(w) && set.length < 14) set.push(w); }));
    return set;
  })();

  // 한글 공통
  function H(area) { return Object.assign({ key: 'combo', label: '소리 조합', goal: 2, half: 1 }, area); }

  const WEEKS = {
    1: {
      n: 1, label: '1주차', title: '기초 스타트', tagline: '기분 좋게 첫 성공 경험 만들기',
      theme: 'ㄱ·ㄴ·ㄷ·ㄹ + ㅏ·ㅓ',
      preview: [
        '한글 ㄱ·ㄴ·ㄷ·ㄹ + ㅏ·ㅓ (가~라 조합·음가·따라쓰기)',
        '숫자 1~10 워밍업 + 11~13 블럭 + 5 안 더하기',
        '영어 A·B·C·D 음가 + Hello/Bye',
        '사고력 2×2 루크 기초 타일 + 색깔 2개 패턴'
      ],
      mins: { hangul: 7, math: 6, english: 6, logic: 6 },
      hangul: {
        desc: 'ㄱ·ㄴ·ㄷ·ㄹ + ㅏ·ㅓ',
        sounds: [
          { type: 'c', char: 'ㄱ', say: '그', word: '기린', emoji: '🦒' },
          { type: 'c', char: 'ㄴ', say: '느', word: '나비', emoji: '🦋' },
          { type: 'c', char: 'ㄷ', say: '드', word: '다람쥐', emoji: '🐿️' },
          { type: 'c', char: 'ㄹ', say: '르', word: '라면', emoji: '🍜' },
          { type: 'v', char: 'ㅏ', say: '아', word: '아이', emoji: '👶' },
          { type: 'v', char: 'ㅓ', say: '어', word: '어흥', emoji: '🐯' }
        ],
        combos: [
          { c: 'ㄱ', v: 'ㅏ', result: '가' }, { c: 'ㄱ', v: 'ㅓ', result: '거' },
          { c: 'ㄴ', v: 'ㅏ', result: '나' }, { c: 'ㄴ', v: 'ㅓ', result: '너' },
          { c: 'ㄷ', v: 'ㅏ', result: '다' }, { c: 'ㄷ', v: 'ㅓ', result: '더' },
          { c: 'ㄹ', v: 'ㅏ', result: '라' }, { c: 'ㄹ', v: 'ㅓ', result: '러' }
        ],
        trace: ['가', '거', '나', '너', '다', '더', '라', '러'],
        read: [
          { text: '가', sub: 'ㄱ + ㅏ', emoji: '🌟' }, { text: '거', sub: 'ㄱ + ㅓ', emoji: '🌟' },
          { text: '나', sub: 'ㄴ + ㅏ', emoji: '🌟' }, { text: '너', sub: 'ㄴ + ㅓ', emoji: '🌟' },
          { text: '다', sub: 'ㄷ + ㅏ', emoji: '🌟' }, { text: '더', sub: 'ㄷ + ㅓ', emoji: '🌟' },
          { text: '라', sub: 'ㄹ + ㅏ', emoji: '🌟' }, { text: '러', sub: 'ㄹ + ㅓ', emoji: '🌟' }
        ]
      },
      math: {
        desc: '1~10 워밍업 + 11~13 블럭 + 5 안 더하기',
        nums: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
        activities: ['blocks', 'add'],
        addLimit: 5, subLimit: 0,
        shapesBoards: null, orderRange: null, skip: false
      },
      english: {
        desc: 'A·B·C·D 음가 + Hello/Bye',
        letters: [
          { letter: 'A', sound: '/æ/', say: 'ah', word: 'apple', ko: '사과', emoji: '🍎' },
          { letter: 'B', sound: '/b/', say: 'buh', word: 'bear', ko: '곰', emoji: '🐻' },
          { letter: 'C', sound: '/k/', say: 'kuh', word: 'cat', ko: '고양이', emoji: '🐱' },
          { letter: 'D', sound: '/d/', say: 'duh', word: 'dog', ko: '강아지', emoji: '🐶' }
        ],
        words: ['hello', 'bye', 'apple', 'bear', 'cat', 'dog'],
        quizWords: W1_QUIZ,
        dialogues: [
          {
            id: 'd1-w1', title: '인사해요 Hello!',
            steps: [
              { who: 'uni', text: 'Hello!', ko: '안녕!', speak: 'Hello!' },
              { who: 'kid', options: ['Hello!', 'Bye!'], answer: 'Hello!', speak: 'Hello!' }
            ]
          },
          {
            id: 'd2-w1', title: '잘 가 Bye!',
            steps: [
              { who: 'uni', text: 'Bye!', ko: '잘 가!', speak: 'Bye!' },
              { who: 'kid', options: ['Bye-bye!', 'Hello!'], answer: 'Bye-bye!', speak: 'Bye-bye!' }
            ]
          }
        ]
      },
      logic: {
        desc: '2×2 루크 기초 타일 + 색깔 2개 패턴',
        activities: ['luke', 'pattern'],
        luke: { cols: 2, rows: 2, mode: 'color' },
        pattern: { types: ['AB'], mode: 'color' },
        shapesBoard: null, odd: false, memory: false
      },
      missions: {
        hangul: [H({}), H({ key: 'trace', label: '따라쓰기', goal: 2, half: 1 }), H({ key: 'read', label: '따라 읽기', goal: 3, half: 1 })],
        math: [{ key: 'blocks', label: '블럭 보기', goal: 2, half: 1 }, { key: 'add', label: '5 안 더하기', goal: 3, half: 1 }],
        english: [{ key: 'phonics', label: '파닉스', goal: 2, half: 1 }, { key: 'speak', label: '따라 말하기', goal: 3, half: 1 }, { key: 'quiz', label: '듣고 퀴즈', goal: 2, half: 1 }, { key: 'dialogue', label: '대화', goal: 1, half: 1 }],
        logic: [{ key: 'luke', label: '루크 타일', goal: 1, half: 1 }, { key: 'pattern', label: '패턴', goal: 2, half: 1 }]
      }
    },

    2: {
      n: 2, label: '2주차', title: '모음·십몇 확장', tagline: '10 + 낱개 감각 잡기',
      theme: 'ㅁ·ㅂ·ㅅ·ㅇ + ㅗ·ㅜ · 14~16',
      preview: [
        '한글 ㅁ·ㅂ·ㅅ·ㅇ + ㅗ·ㅜ (마~아 조합 + 2글자 단어 따라 읽기)',
        '숫자 14~16 (10 묶음 + 낱개 블럭!) + 10 안 더하기·빼기',
        '영어 E·F·G·H 음가 + 동물 4단어 + "What\'s this?"',
        '사고력 2×3 루크 + 도형(동그라미·세모·네모) 채우기'
      ],
      mins: { hangul: 7, math: 6, english: 6, logic: 6 },
      hangul: {
        desc: 'ㅁ·ㅂ·ㅅ·ㅇ + ㅗ·ㅜ',
        sounds: [
          { type: 'c', char: 'ㅁ', say: '므', word: '무지개', emoji: '🌈' },
          { type: 'c', char: 'ㅂ', say: '브', word: '바나나', emoji: '🍌' },
          { type: 'c', char: 'ㅅ', say: '스', word: '사자', emoji: '🦁' },
          { type: 'c', char: 'ㅇ', say: '응', word: '왕관', emoji: '👑' },
          { type: 'v', char: 'ㅗ', say: '오', word: '오리', emoji: '🦆' },
          { type: 'v', char: 'ㅜ', say: '우', word: '우유', emoji: '🥛' }
        ],
        combos: [
          { c: 'ㅁ', v: 'ㅏ', result: '마' }, { c: 'ㅁ', v: 'ㅗ', result: '모' },
          { c: 'ㅂ', v: 'ㅏ', result: '바' }, { c: 'ㅂ', v: 'ㅗ', result: '보' },
          { c: 'ㅅ', v: 'ㅏ', result: '사' }, { c: 'ㅅ', v: 'ㅗ', result: '소' }, { c: 'ㅅ', v: 'ㅜ', result: '수' },
          { c: 'ㅇ', v: 'ㅏ', result: '아' }, { c: 'ㅇ', v: 'ㅗ', result: '오' }, { c: 'ㅇ', v: 'ㅜ', result: '우' }
        ],
        trace: ['마', '모', '바', '보', '아', '오', '소', '수'],
        read: [
          { text: '나무', sub: '나 + 무', emoji: '🌳' }, { text: '바다', sub: '바 + 다', emoji: '🌊' },
          { text: '모자', sub: '모 + 자', emoji: '🧢' }, { text: '수박', sub: '수 + 박', emoji: '🍉' },
          { text: '오리', sub: '오 + 리', emoji: '🦆' }, { text: '우유', sub: '우 + 유', emoji: '🥛' }
        ]
      },
      math: {
        desc: '14~16 (10 + 낱개) + 10 안 더하기·빼기',
        nums: [10, 14, 15, 16],
        activities: ['blocks', 'add', 'sub'],
        addLimit: 10, subLimit: 10,
        shapesBoards: null, orderRange: null, skip: false
      },
      english: {
        desc: 'E·F·G·H 음가 + 동물 4단어 + What\'s this?',
        letters: [
          { letter: 'E', sound: '/e/', say: 'eh', word: 'egg', ko: '달걀', emoji: '🥚' },
          { letter: 'F', sound: '/f/', say: 'fuh', word: 'fish', ko: '물고기', emoji: '🐟' },
          { letter: 'G', sound: '/g/', say: 'guh', word: 'goat', ko: '염소', emoji: '🐐' },
          { letter: 'H', sound: '/h/', say: 'huh', word: 'hat', ko: '모자', emoji: '🎩' }
        ],
        words: ['cat', 'dog', 'fish', 'duck', 'pig', 'bear'],
        quizWords: W2_QUIZ,
        dialogues: [
          {
            id: 'd1-w2', title: 'What\'s this? 🐱',
            steps: [
              { who: 'uni', text: "What's this?", ko: '이게 뭐야?', speak: "What's this?", pic: '🐱' },
              { who: 'kid', options: ["It's a cat!", "It's a dog!", "It's a duck!"], answer: "It's a cat!", speak: "It's a cat!" }
            ]
          },
          {
            id: 'd2-w2', title: 'What\'s this? 🦆',
            steps: [
              { who: 'uni', text: "What's this?", ko: '이게 뭐야?', speak: "What's this?", pic: '🦆' },
              { who: 'kid', options: ["It's a duck!", "It's a pig!", "It's a fish!"], answer: "It's a duck!", speak: "It's a duck!" }
            ]
          }
        ]
      },
      logic: {
        desc: '2×3 루크 + 동그라미·세모·네모 도형 채우기',
        activities: ['luke', 'shapes', 'pattern'],
        luke: { cols: 3, rows: 2, mode: 'shape' },
        pattern: { types: ['AB', 'AAB'], mode: 'shape' },
        shapesBoard: 'house',
        odd: false, memory: false
      },
      missions: {
        hangul: [H({}), H({ key: 'trace', label: '따라쓰기', goal: 2, half: 1 }), H({ key: 'read', label: '따라 읽기', goal: 3, half: 1 })],
        math: [{ key: 'blocks', label: '블럭 보기', goal: 2, half: 1 }, { key: 'add', label: '10 안 더하기', goal: 2, half: 1 }, { key: 'sub', label: '10 안 빼기', goal: 2, half: 1 }],
        english: [{ key: 'phonics', label: '파닉스', goal: 2, half: 1 }, { key: 'speak', label: '따라 말하기', goal: 3, half: 1 }, { key: 'quiz', label: '듣고 퀴즈', goal: 2, half: 1 }, { key: 'dialogue', label: '대화', goal: 1, half: 1 }],
        logic: [{ key: 'luke', label: '루크 타일', goal: 1, half: 1 }, { key: 'shapes', label: '도형 채우기', goal: 1, half: 1 }, { key: 'pattern', label: '패턴', goal: 1, half: 1 }]
      }
    },

    3: {
      n: 3, label: '3주차', title: '자음 마무리·20 완성', tagline: '이름 서·연 써 보기',
      theme: 'ㅈ·ㅊ·ㅋ·ㅌ + ㅡ·ㅣ · 17~20',
      preview: [
        '한글 ㅈ·ㅊ·ㅋ·ㅌ + ㅡ·ㅣ (자~타 조합 + 이름 "서·연" 따라쓰기!)',
        '숫자 17~20 완성 + 1~20 순서 맞추기 + 10 안 뺄셈',
        '영어 I·J·K·L 음가 + 과일·색깔 + "It\'s a ~!"',
        '사고력 3×2 루크 + 다른 그림 찾기 · 기억 짝맞추기'
      ],
      mins: { hangul: 7, math: 6, english: 6, logic: 6 },
      hangul: {
        desc: 'ㅈ·ㅊ·ㅋ·ㅌ + ㅡ·ㅣ + 서·연',
        sounds: [
          { type: 'c', char: 'ㅈ', say: '즈', word: '자동차', emoji: '🚗' },
          { type: 'c', char: 'ㅊ', say: '츠', word: '치즈', emoji: '🧀' },
          { type: 'c', char: 'ㅋ', say: '크', word: '코끼리', emoji: '🐘' },
          { type: 'c', char: 'ㅌ', say: '트', word: '토끼', emoji: '🐰' },
          { type: 'v', char: 'ㅡ', say: '으', word: '으뜸', emoji: '🥇' },
          { type: 'v', char: 'ㅣ', say: '이', word: '이불', emoji: '🛏️' }
        ],
        combos: [
          { c: 'ㅈ', v: 'ㅏ', result: '자' }, { c: 'ㅈ', v: 'ㅣ', result: '지' },
          { c: 'ㅊ', v: 'ㅏ', result: '차' }, { c: 'ㅊ', v: 'ㅣ', result: '치' },
          { c: 'ㅋ', v: 'ㅏ', result: '카' }, { c: 'ㅋ', v: 'ㅣ', result: '키' },
          { c: 'ㅌ', v: 'ㅏ', result: '타' }, { c: 'ㅌ', v: 'ㅣ', result: '티' }
        ],
        trace: [
          { char: '자', parts: 'ㅈ + ㅏ' }, { char: '지', parts: 'ㅈ + ㅣ' },
          { char: '차', parts: 'ㅊ + ㅏ' }, { char: '치', parts: 'ㅊ + ㅣ' },
          { char: '카', parts: 'ㅋ + ㅏ' }, { char: '키', parts: 'ㅋ + ㅣ' },
          { char: '타', parts: 'ㅌ + ㅏ' }, { char: '티', parts: 'ㅌ + ㅣ' },
          { char: '서', parts: 'ㅅ + ㅓ · 내 이름!', name: true }, { char: '연', parts: 'ㅇ + ㅕ + ㄴ · 내 이름!', name: true }
        ],
        read: [
          { text: '기차', sub: '기 + 차', emoji: '🚂' }, { text: '치마', sub: '치 + 마', emoji: '👗' },
          { text: '지도', sub: '지 + 도', emoji: '🗺️' }, { text: '코', sub: 'ㅋ + ㅗ', emoji: '👃' },
          { text: '카드', sub: '카 + 드', emoji: '💳' }, { text: '트럭', sub: '트 + 럭', emoji: '🚚' }
        ]
      },
      math: {
        desc: '17~20 완성 + 순서 맞추기 + 10 안 뺄셈',
        nums: [17, 18, 19, 20],
        activities: ['blocks', 'order', 'sub'],
        addLimit: 0, subLimit: 10,
        shapesBoards: null, orderRange: [11, 20], skip: false
      },
      english: {
        desc: 'I·J·K·L 음가 + 과일·색깔 + It\'s a ~!',
        letters: [
          { letter: 'I', sound: '/ɪ/', say: 'ih', word: 'igloo', ko: '이글루', emoji: '🧊' },
          { letter: 'J', sound: '/dʒ/', say: 'juh', word: 'jelly', ko: '젤리', emoji: '🍮' },
          { letter: 'K', sound: '/k/', say: 'kuh', word: 'kite', ko: '연', emoji: '🪁' },
          { letter: 'L', sound: '/l/', say: 'luh', word: 'lion', ko: '사자', emoji: '🦁' }
        ],
        words: ['apple', 'banana', 'grape', 'orange', 'red', 'blue', 'yellow', 'green'],
        quizWords: W3_QUIZ,
        dialogues: [
          {
            id: 'd1-w3', title: "It's a banana! 🍌",
            steps: [
              { who: 'uni', text: "What's this?", ko: '이게 뭐야?', speak: "What's this?", pic: '🍌' },
              { who: 'kid', options: ["It's a banana!", "It's an apple!", "It's a grape!"], answer: "It's a banana!", speak: "It's a banana!" }
            ]
          },
          {
            id: 'd2-w3', title: 'What color is it? 🔴',
            steps: [
              { who: 'uni', text: 'What color is it?', ko: '무슨 색이야?', speak: 'What color is it?', pic: '🔴' },
              { who: 'kid', options: ["It's red!", "It's blue!", "It's green!"], answer: "It's red!", speak: "It's red!" }
            ]
          }
        ]
      },
      logic: {
        desc: '3×2 루크 + 다른 그림 찾기 · 기억 짝맞추기',
        activities: ['luke', 'odd', 'memory'],
        luke: { cols: 2, rows: 3, mode: 'count' },
        pattern: { types: ['AB'], mode: 'color' },
        shapesBoard: null, odd: true, memory: true
      },
      missions: {
        hangul: [H({}), H({ key: 'trace', label: '따라쓰기', goal: 2, half: 1 }), H({ key: 'read', label: '따라 읽기', goal: 3, half: 1 })],
        math: [{ key: 'blocks', label: '블럭 보기', goal: 2, half: 1 }, { key: 'order', label: '순서 맞추기', goal: 1, half: 1 }, { key: 'sub', label: '10 안 빼기', goal: 3, half: 1 }],
        english: [{ key: 'phonics', label: '파닉스', goal: 2, half: 1 }, { key: 'speak', label: '따라 말하기', goal: 3, half: 1 }, { key: 'quiz', label: '듣고 퀴즈', goal: 2, half: 1 }, { key: 'dialogue', label: '대화', goal: 1, half: 1 }],
        logic: [{ key: 'luke', label: '루크 타일', goal: 1, half: 1 }, { key: 'odd', label: '다른 그림', goal: 2, half: 1 }, { key: 'memory', label: '기억 짝맞추기', goal: 1, half: 1 }]
      }
    },

    4: {
      n: 4, label: '4주차', title: '첫 문장·복습', tagline: '곱셈 씨앗 + 유니콘 왕관',
      theme: 'ㅍ·ㅎ + 첫 문장 · 1~20 총복습 · 2씩 세기',
      preview: [
        '한글 ㅍ·ㅎ 완성 + 아는 글자로 짧은 2어절 읽기 ("아기 토끼")',
        '숫자 1~20 총복습 + 2씩 묶어 세기 맛보기(곱셈 씨앗) + 도형 블럭',
        '영어 M·N·O·P 음가 + 1~3주차 단어 퀴즈 + 2턴 인사',
        '사고력 1~3주차 루크·패턴 총복습 + 왕관 스티커!'
      ],
      mins: { hangul: 7, math: 6, english: 6, logic: 6 },
      hangul: {
        desc: 'ㅍ·ㅎ 완성 + 첫 2어절 읽기',
        sounds: [
          { type: 'c', char: 'ㅍ', say: '프', word: '포도', emoji: '🍇' },
          { type: 'c', char: 'ㅎ', say: '흐', word: '하트', emoji: '💗' },
          { type: 'v', char: 'ㅏ', say: '아', word: '아이', emoji: '👶' },
          { type: 'v', char: 'ㅓ', say: '어', word: '어흥', emoji: '🐯' },
          { type: 'v', char: 'ㅗ', say: '오', word: '오리', emoji: '🦆' },
          { type: 'v', char: 'ㅜ', say: '우', word: '우유', emoji: '🥛' },
          { type: 'v', char: 'ㅡ', say: '으', word: '으뜸', emoji: '🥇' },
          { type: 'v', char: 'ㅣ', say: '이', word: '이불', emoji: '🛏️' }
        ],
        combos: [
          { c: 'ㅍ', v: 'ㅏ', result: '파' }, { c: 'ㅍ', v: 'ㅗ', result: '포' },
          { c: 'ㅍ', v: 'ㅜ', result: '푸' }, { c: 'ㅍ', v: 'ㅣ', result: '피' },
          { c: 'ㅎ', v: 'ㅏ', result: '하' }, { c: 'ㅎ', v: 'ㅗ', result: '호' },
          { c: 'ㅎ', v: 'ㅜ', result: '후' }, { c: 'ㅎ', v: 'ㅣ', result: '히' }
        ],
        trace: ['파', '포', '푸', '피', '하', '호', '후', '히'],
        read: [
          { text: '아기 토끼', sub: '아기 + 토끼', emoji: '🐰' }, { text: '하얀 구름', sub: '하얀 + 구름', emoji: '☁️' },
          { text: '포도 송이', sub: '포도 + 송이', emoji: '🍇' }, { text: '피자 한 조각', sub: '피자 + 한 조각', emoji: '🍕' },
          { text: '호랑이 가면', sub: '호랑이 + 가면', emoji: '🐯' }, { text: '무지개 다리', sub: '무지개 + 다리', emoji: '🌈' }
        ]
      },
      math: {
        desc: '1~20 총복습 + 2씩 묶어 세기 + 도형 블럭',
        nums: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
        activities: ['blocks', 'skip', 'shapes'],
        addLimit: 0, subLimit: 0,
        shapesBoards: ['house', 'rocket'], orderRange: null, skip: true
      },
      english: {
        desc: 'M·N·O·P 음가 + 1~3주차 단어 퀴즈 + 2턴 인사',
        letters: [
          { letter: 'M', sound: '/m/', say: 'mm', word: 'moon', ko: '달', emoji: '🌙' },
          { letter: 'N', sound: '/n/', say: 'nn', word: 'nose', ko: '코', emoji: '👃' },
          { letter: 'O', sound: '/ɒ/', say: 'oh', word: 'octopus', ko: '문어', emoji: '🐙' },
          { letter: 'P', sound: '/p/', say: 'puh', word: 'pig', ko: '돼지', emoji: '🐷' }
        ],
        words: ['moon', 'nose', 'octopus', 'pig', 'apple', 'banana'],
        quizWords: W4_QUIZ,
        dialogues: [
          {
            id: 'd1-w4', title: '2턴 인사 + What\'s this? 🐶',
            steps: [
              { who: 'uni', text: 'Hello!', ko: '안녕!', speak: 'Hello!' },
              { who: 'kid', options: ['Hello!', 'Bye!'], answer: 'Hello!', speak: 'Hello!' },
              { who: 'uni', text: "What's this?", ko: '이게 뭐야?', speak: "What's this?", pic: '🐶' },
              { who: 'kid', options: ["It's a dog!", "It's a cat!", "It's a duck!"], answer: "It's a dog!", speak: "It's a dog!" }
            ]
          },
          {
            id: 'd2-w4', title: '2턴 인사 + What\'s this? 🍌',
            steps: [
              { who: 'uni', text: 'Hi!', ko: '안녕!', speak: 'Hi!' },
              { who: 'kid', options: ['Hi!', 'Bye!'], answer: 'Hi!', speak: 'Hi!' },
              { who: 'uni', text: "What's this?", ko: '이게 뭐야?', speak: "What's this?", pic: '🍌' },
              { who: 'kid', options: ["It's a banana!", "It's an apple!"], answer: "It's a banana!", speak: "It's a banana!" }
            ]
          }
        ]
      },
      logic: {
        desc: '1~3주차 루크·패턴 총복습 + 왕관 스티커',
        activities: ['luke', 'pattern', 'odd', 'memory'],
        luke: { cols: 3, rows: 2, mode: 'mix' },
        pattern: { types: ['AB', 'AAB', 'ABC'], mode: 'mix' },
        shapesBoard: 'house', odd: true, memory: true
      },
      missions: {
        hangul: [H({}), H({ key: 'trace', label: '따라쓰기', goal: 2, half: 1 }), H({ key: 'read', label: '따라 읽기', goal: 3, half: 1 })],
        math: [{ key: 'blocks', label: '블럭 보기', goal: 2, half: 1 }, { key: 'skip', label: '2씩 세기', goal: 2, half: 1 }, { key: 'shapes', label: '도형 블럭', goal: 1, half: 1 }],
        english: [{ key: 'phonics', label: '파닉스', goal: 2, half: 1 }, { key: 'speak', label: '따라 말하기', goal: 3, half: 1 }, { key: 'quiz', label: '듣고 퀴즈', goal: 2, half: 1 }, { key: 'dialogue', label: '대화', goal: 1, half: 1 }],
        logic: [{ key: 'luke', label: '루크 타일', goal: 1, half: 1 }, { key: 'pattern', label: '패턴', goal: 2, half: 1 }, { key: 'odd', label: '다른 그림', goal: 1, half: 1 }, { key: 'memory', label: '기억 짝맞추기', goal: 1, half: 1 }]
      }
    }
  };

  // 도형 채우기 판 (logic) — 4×4
  const SHAPE_BOARDS = {
    house: {
      name: '동그라미·세모·네모 집',
      grid: [
        ['', 'T', 'T', ''],
        ['T', 'T', 'T', 'T'],
        ['S', 'S', 'S', 'S'],
        ['S', 'C', 'S', 'S']
      ]
    },
    fish: {
      name: '동그라미·세모 물고기',
      grid: [
        ['', '', 'C', 'C'],
        ['T', 'C', 'C', 'C'],
        ['T', 'C', 'C', 'C'],
        ['', '', 'C', 'C']
      ]
    }
  };

  // 숫자 도형 블럭 판 (math, 4주차) — 5×4, 색 코드
  const BLOCK_BOARDS = {
    house: {
      name: '알록달록 집',
      cols: 5, rows: 4,
      grid: [
        ['', 'R', 'R', 'R', ''],
        ['R', 'R', 'R', 'R', 'R'],
        ['', 'Y', 'S', 'Y', ''],
        ['', 'Y', 'S', 'Y', '']
      ]
    },
    rocket: {
      name: '반짝 로켓',
      cols: 5, rows: 4,
      grid: [
        ['', '', 'P', '', ''],
        ['', 'P', 'S', 'P', ''],
        ['', 'S', 'Y', 'S', ''],
        ['G', 'S', 'S', 'S', 'G']
      ]
    }
  };

  const PATTERN_COLORS = [
    { id: 'red', color: '#FB7185', name: '핑크' },
    { id: 'purple', color: '#A78BFA', name: '보라' },
    { id: 'yellow', color: '#FCD34D', name: '노랑' },
    { id: 'mint', color: '#6EE7B7', name: '민트' },
    { id: 'sky', color: '#7DD3FC', name: '하늘' }
  ];
  const PATTERN_SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond'];

  /* ================= v2: 유니콘 구름섬 퀘스트 (LV.1 ~ LV.4) ================= */
  // LV = 기존 1~4주차 맞춤 진도(한글·숫자·영어·사고력)를 4영역 섞은 퀘스트 여정으로 재배치.
  // item 이 있으면 그 항목을 하면 완료, 없으면(n) 그 활동을 n번 하면 완료. half=true 는 절반 모드(🍃)에 포함.
  const LEVEL_META = {
    1: { n: 1, icon: '📖', short: '한글 ㄱㄴㄷㄹ · 숫자 1~13 · 영어 A~D · 루크', full: 'LV.1 · 기초 스타트' },
    2: { n: 2, icon: '🏰', short: '한글 ㅁㅂㅅㅇ · 숫자 14~16 · 영어 E~H · 도형', full: 'LV.2 · 모음·십몇 확장' },
    3: { n: 3, icon: '☁️', short: '한글 ㅈㅊㅋㅌ · 숫자 17~20 · 영어 I~L · 짝맞추기', full: 'LV.3 · 자음 마무리·20 완성' },
    4: { n: 4, icon: '👑', short: '한글 ㅍㅎ · 1~20 복습 · 영어 M~P · 총복습', full: 'LV.4 · 첫 문장·복습' }
  };

  const QUESTS = {
    1: [
      { id: 'L1-combo',    area: 'hangul',  sub: 'combo',    item: '가', icon: '🧩', label: 'ㄱ+ㅏ=가 조합', half: true },
      { id: 'L1-blocks',   area: 'math',    sub: 'blocks',   item: '11', icon: '🧱', label: '11 블럭 (10+1)', half: true },
      { id: 'L1-phonics',  area: 'english', sub: 'phonics',  item: 'A',  icon: '🔤', label: 'A 파닉스', half: true },
      { id: 'L1-luke',     area: 'logic',   sub: 'luke',     item: null, n: 1, icon: '🧩', label: '루크 1판', half: true },
      { id: 'L1-trace',    area: 'hangul',  sub: 'trace',    item: '가', icon: '✏️', label: '가 따라쓰기', half: true },
      { id: 'L1-add',      area: 'math',    sub: 'add',      item: null, n: 1, icon: '➕', label: '5 안 더하기', half: false },
      { id: 'L1-quiz',     area: 'english', sub: 'quiz',     item: null, n: 1, icon: '👂', label: '듣고 고르기', half: false },
      { id: 'L1-pattern',  area: 'logic',   sub: 'pattern',  item: null, n: 1, icon: '🔴', label: '색깔 패턴', half: false },
      { id: 'L1-read',     area: 'hangul',  sub: 'read',     item: '가', icon: '📖', label: '가 따라 읽기', half: false },
      { id: 'L1-dialogue', area: 'english', sub: 'dialogue', item: null, n: 1, icon: '💬', label: 'Hello! 대화', half: false }
    ],
    2: [
      { id: 'L2-combo',    area: 'hangul',  sub: 'combo',    item: '마',   icon: '🧩', label: 'ㅁ+ㅏ=마 조합', half: true },
      { id: 'L2-blocks',   area: 'math',    sub: 'blocks',   item: '14',   icon: '🧱', label: '14 블럭 (10+4)', half: true },
      { id: 'L2-phonics',  area: 'english', sub: 'phonics',  item: 'E',    icon: '🔤', label: 'E 파닉스', half: true },
      { id: 'L2-luke',     area: 'logic',   sub: 'luke',     item: null, n: 1, icon: '🧩', label: '2×3 루크 1판', half: true },
      { id: 'L2-trace',    area: 'hangul',  sub: 'trace',    item: '마',   icon: '✏️', label: '마 따라쓰기', half: false },
      { id: 'L2-add',      area: 'math',    sub: 'add',      item: null, n: 1, icon: '➕', label: '10 안 더하기', half: false },
      { id: 'L2-quiz',     area: 'english', sub: 'quiz',     item: null, n: 1, icon: '👂', label: '동물 듣고 고르기', half: false },
      { id: 'L2-shapes',   area: 'logic',   sub: 'shapes',   item: null, n: 1, icon: '🔺', label: '도형 집 채우기', half: false },
      { id: 'L2-read',     area: 'hangul',  sub: 'read',     item: '나무', icon: '📖', label: '나무 따라 읽기', half: true },
      { id: 'L2-sub',      area: 'math',    sub: 'sub',      item: null, n: 1, icon: '➖', label: '10 안 빼기', half: false },
      { id: 'L2-dialogue', area: 'english', sub: 'dialogue', item: null, n: 1, icon: '💬', label: "What's this? 대화", half: false }
    ],
    3: [
      { id: 'L3-combo',    area: 'hangul',  sub: 'combo',    item: '자',     icon: '🧩', label: 'ㅈ+ㅏ=자 조합', half: true },
      { id: 'L3-blocks',   area: 'math',    sub: 'blocks',   item: '17',     icon: '🧱', label: '17 블럭 (10+7)', half: true },
      { id: 'L3-phonics',  area: 'english', sub: 'phonics',  item: 'I',      icon: '🔤', label: 'I 파닉스', half: true },
      { id: 'L3-luke',     area: 'logic',   sub: 'luke',     item: null, n: 1, icon: '🧩', label: '3×2 루크 1판', half: true },
      { id: 'L3-trace',    area: 'hangul',  sub: 'trace',    item: '서',     icon: '✏️', label: '내 이름 "서" 따라쓰기', half: true },
      { id: 'L3-order',    area: 'math',    sub: 'order',    item: null, n: 1, icon: '🔢', label: '11~20 순서 맞추기', half: false },
      { id: 'L3-dialogue', area: 'english', sub: 'dialogue', item: null, n: 1, icon: '💬', label: "It's a ~! 대화", half: false },
      { id: 'L3-odd',      area: 'logic',   sub: 'odd',      item: null, n: 1, icon: '🔍', label: '다른 그림 찾기', half: false },
      { id: 'L3-read',     area: 'hangul',  sub: 'read',     item: '기차',   icon: '📖', label: '기차 따라 읽기', half: false },
      { id: 'L3-sub',      area: 'math',    sub: 'sub',      item: null, n: 1, icon: '➖', label: '10 안 빼기', half: false },
      { id: 'L3-memory',   area: 'logic',   sub: 'memory',   item: null, n: 1, icon: '🧠', label: '기억 짝맞추기', half: false }
    ],
    4: [
      { id: 'L4-combo',    area: 'hangul',  sub: 'combo',    item: '파',       icon: '🧩', label: 'ㅍ+ㅏ=파 조합', half: true },
      { id: 'L4-blocks',   area: 'math',    sub: 'blocks',   item: '20',       icon: '🧱', label: '20 블럭 (10+10)', half: true },
      { id: 'L4-phonics',  area: 'english', sub: 'phonics',  item: 'M',        icon: '🔤', label: 'M 파닉스', half: true },
      { id: 'L4-luke',     area: 'logic',   sub: 'luke',     item: null, n: 1,  icon: '🧩', label: '루크 총복습 1판', half: true },
      { id: 'L4-trace',    area: 'hangul',  sub: 'trace',    item: '파',       icon: '✏️', label: '파 따라쓰기', half: false },
      { id: 'L4-skip',     area: 'math',    sub: 'skip',     item: null, n: 1,  icon: '🐰', label: '2씩 세기', half: false },
      { id: 'L4-dialogue', area: 'english', sub: 'dialogue', item: null, n: 1,  icon: '💬', label: '2턴 인사 대화', half: false },
      { id: 'L4-pattern',  area: 'logic',   sub: 'pattern',  item: null, n: 1,  icon: '🔴', label: '패턴 총복습', half: false },
      { id: 'L4-read',     area: 'hangul',  sub: 'read',     item: '아기 토끼', icon: '📖', label: '아기 토끼 따라 읽기', half: true },
      { id: 'L4-mshapes',  area: 'math',    sub: 'shapes',   item: null, n: 1,  icon: '🟦', label: '도형 블럭 집', half: false },
      { id: 'L4-memory',   area: 'logic',   sub: 'memory',   item: null, n: 1,  icon: '🧠', label: '기억 짝맞추기', half: false }
    ]
  };

  window.SSData = {
    NUM_NATIVE, NUM_SINO, NUM_COLORS, PILLAR_COLOR,
    STICKERS, CROWN_STICKER, WORDS, WEEKS, SHAPE_BOARDS, BLOCK_BOARDS,
    PATTERN_COLORS, PATTERN_SHAPES, LEVEL_META, QUESTS
  };
})();
