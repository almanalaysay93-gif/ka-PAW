const shelf = document.querySelector('.shelf')
const items = [...shelf.children]
const filters = [...document.querySelectorAll('.filters button')]
const search = document.querySelector('#search')
const sort = document.querySelector('#sort')
const reset = document.querySelector('#reset')
let category = 'All'

function refresh() {
  const terms = search.value.trim().toLowerCase().split(/\s+/)
  let count = 0
  const ordered = [...items]
  if (sort.value !== 'featured') {
    ordered.sort((a,b) => (a.dataset.price - b.dataset.price) * Number(sort.value))
  }
  for (const item of ordered) {
    const text = (item.dataset.category + ' ' + item.textContent).toLowerCase()
    item.hidden = (category !== 'All' && category !== item.dataset.category) ||
      !terms.every(term => text.includes(term))
    if (!item.hidden) count++
    shelf.append(item)
  }
  document.querySelector('#count').textContent = count ? count + (count === 1 ? ' product' : ' products') : 'No matches. Try another search.'
  reset.hidden = !search.value && category === 'All' && sort.value === 'featured'
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.textContent === category)))
}
filters.forEach(button => button.onclick = () => {
  category = button.textContent
  refresh()
})
search.oninput = sort.onchange = refresh
reset.onclick = () => {
  search.value = ''
  category = 'All'
  sort.value = 'featured'
  refresh()
  search.focus()
}
refresh()
