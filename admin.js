const storageKey = 'fireproof-paper-content';
const editableSelector = '.eyebrow,h1,h2,h3,p,.seal,.bigquote,.card strong,.step span,.flame b';
const select = document.querySelector('#slide-select');
const fields = document.querySelector('#fields');
const status = document.querySelector('#status');
let originals = [];
let draftSlides = [];

function editableElements(slide) {
  return [...slide.querySelectorAll(editableSelector)];
}

function readDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved?.format !== 'fireproof-paper-local-edits' || saved.version !== 1 || !Array.isArray(saved.slides)) return null;
    return saved.slides;
  } catch {
    return null;
  }
}

function renderFields() {
  const slideIndex = Number(select.value);
  fields.replaceChildren();
  draftSlides[slideIndex].forEach((value, elementIndex) => {
    const label = document.createElement('label');
    const textarea = document.createElement('textarea');
    const fieldId = `slide-${slideIndex}-text-${elementIndex}`;
    label.htmlFor = fieldId;
    label.textContent = `文字 ${elementIndex + 1}`;
    textarea.id = fieldId;
    textarea.value = value;
    fields.append(label, textarea);
  });
}

async function initialize() {
  try {
    const response = await fetch('./index.html', { cache: 'no-store' });
    if (!response.ok) throw new Error(`無法載入簡報內容（HTTP ${response.status}）`);
    const source = new DOMParser().parseFromString(await response.text(), 'text/html');
    const slides = [...source.querySelectorAll('.slide')];
    if (!slides.length) throw new Error('簡報中找不到可編輯頁面');

    originals = slides.map(slide => editableElements(slide).map(element => element.textContent));
    const saved = readDraft();
    draftSlides = originals.map((values, slideIndex) => values.map((value, elementIndex) => {
      const savedValue = saved?.[slideIndex]?.[elementIndex];
      return typeof savedValue === 'string' ? savedValue : value;
    }));

    slides.forEach((slide, index) => {
      const heading = slide.querySelector('h1,h2,h3');
      const eyebrow = slide.querySelector('.eyebrow');
      const title = heading?.textContent.trim() || eyebrow?.textContent.trim() || '簡報頁';
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = `${String(index + 1).padStart(2, '0')}｜${title}`;
      select.append(option);
    });
    select.addEventListener('change', renderFields);
    renderFields();
    status.textContent = saved ? '已載入此瀏覽器中的本機草稿。' : '目前顯示公開簡報的原始文字。';
  } catch (error) {
    status.textContent = `編輯器載入失敗：${error.message}`;
    document.querySelector('#save').disabled = true;
    document.querySelector('#export').disabled = true;
    select.disabled = true;
  }
}

document.querySelector('#save').addEventListener('click', () => {
  const slideIndex = Number(select.value);
  draftSlides[slideIndex] = [...fields.querySelectorAll('textarea')].map(field => field.value);
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      format: 'fireproof-paper-local-edits',
      version: 1,
      slides: draftSlides
    }));
    status.textContent = '本機草稿已儲存。開啟簡報即可預覽修改。';
  } catch (error) {
    status.textContent = `儲存失敗：${error.message}。請匯出備份或釋放瀏覽器儲存空間。`;
  }
});

document.querySelector('#export').addEventListener('click', () => {
  const slideIndex = Number(select.value);
  draftSlides[slideIndex] = [...fields.querySelectorAll('textarea')].map(field => field.value);
  const data = JSON.stringify({ format: 'fireproof-paper-local-edits', version: 1, slides: draftSlides }, null, 2);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  link.download = 'fireproof-paper-draft.json';
  link.click();
  URL.revokeObjectURL(link.href);
  status.textContent = '草稿備份已匯出。';
});

document.querySelector('#reset').addEventListener('click', () => {
  if (!confirm('要清除此瀏覽器中儲存的所有簡報修改嗎？')) return;
  try {
    localStorage.removeItem(storageKey);
    draftSlides = originals.map(values => [...values]);
    renderFields();
    status.textContent = '本機修改已清除，現在顯示公開簡報原始文字。';
  } catch (error) {
    status.textContent = `清除失敗：${error.message}`;
  }
});

initialize();
