const savedMemories = document.querySelector('#saved-memories');
for (const month of savedMemories.dataset.months.split(',')) {
 let memory;
 try {
  memory = localStorage.getItem(`our-story-chapter-${month}`);
 } catch {
  break;
 }
 if (!memory?.trim()) continue;
 if (savedMemories.hidden) {
  const heading = document.createElement('h2');
  heading.textContent = '之前记下的回忆';
  savedMemories.append(heading);
  savedMemories.hidden = false;
 }
 const paragraph = document.createElement('p');
 paragraph.textContent = memory;
 savedMemories.append(paragraph);
}
