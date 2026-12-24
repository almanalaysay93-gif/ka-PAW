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
    const text = (item.dataset.category + ' ' + item.querySelector('h2').textContent + ' ' + item.querySelector('small').textContent).toLowerCase()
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

const bag = document.querySelector('#bag')
const openBag = document.querySelector('.cart-open')
const lines = document.querySelector('#lines')
const review = document.querySelector('#review')
const next = document.querySelector('#next-step')
const subtotal = document.querySelector('#subtotal')
const key = 'kapaw-demo-basket-v1'
const products = items.map(item => ({
  item, name: item.querySelector('h2').textContent, price: Number(item.dataset.price), qty: 0
}))
try {
  const saved = JSON.parse(localStorage.getItem(key) || '{}')
  for (const p of products) {
    const n = saved[p.name]
    if (Number.isInteger(n) && n > 0 && n <= 99) p.qty = n
  }
} catch { /* Keep an in-memory cart when browser storage is unavailable. */ }

function updateCart() {
  const count = products.reduce((sum,p) => sum + p.qty, 0)
  openBag.textContent = 'Cart (' + count + ')'
  try {
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(products.map(p => [p.name,p.qty]))))
  } catch { /* Private browsing may restrict storage. */ }
}
function button(label, action, parent) {
  const el = document.createElement('button')
  el.textContent = label
  el.onclick = action
  parent.append(el)
  return el
}
function renderBag(checkout = false) {
  const selected = products.filter(p => p.qty)
  review.hidden = !checkout
  document.querySelector('#bag-title').textContent = checkout ? 'Review order' : 'Your cart'
  lines.replaceChildren()
  for (const p of selected) {
    const row = document.createElement('div')
    row.className = 'line'
    const info = document.createElement('div')
    info.textContent = p.name + ' · ' + p.qty + ' × ₱' + p.price
    row.append(p.item.querySelector('.photo').cloneNode(),info)
    lines.append(row)
    if (checkout) continue
    info.append(document.createElement('br'))
    for (const [label,delta] of [['−',-1],['+',1],['Remove',-p.qty]]) {
      const control = button(label, () => {
        p.qty += delta
        updateCart()
        renderBag()
        const replacement = [...lines.querySelectorAll('button')].find(b => b.ariaLabel === control.ariaLabel && !b.disabled)
        ;(replacement || document.querySelector('#close-bag')).focus()
      }, info)
      control.ariaLabel = (label === '+' ? 'Increase' : label === '−' ? 'Decrease' : label) + ' ' + p.name
      control.disabled = delta === 1 && p.qty === 99
    }
  }
  const total = selected.reduce((sum,p) => sum + p.qty * p.price,0)
  subtotal.textContent = total ? 'Product subtotal · ₱' + total.toLocaleString('en-PH') : 'Your cart is empty.'
  next.textContent = !total ? 'Continue shopping' : checkout ? 'Complete demo order' : 'Demo checkout'
  next.onclick = () => {
    if (!total) return bag.close()
    if (!checkout) {
      renderBag(true)
      document.querySelector('#delivery').focus()
      return
    }
    const method = document.querySelector('#delivery').value
    products.forEach(p => p.qty = 0)
    updateCart()
    review.hidden = true
    document.querySelector('#bag-title').textContent = 'Demo complete'
    lines.textContent = method + ' · No order was sent or payment taken.'
    next.textContent = 'Continue shopping'
    next.onclick = () => bag.close()
  }
}
for (const p of products) {
  const add = button('Add to cart', () => {
    p.qty = Math.min(99,p.qty + 1)
    updateCart()
    add.textContent = p.qty === 99 ? 'Limit reached' : 'Added ✓'
    clearTimeout(add.timer)
    add.timer = setTimeout(() => { add.textContent = 'Add to cart' },1200)
  },p.item)
  add.className = 'add-item'
  add.ariaLabel = 'Add to cart · ' + p.name
}
openBag.onclick = () => { renderBag(); bag.showModal() }
document.querySelector('#close-bag').onclick = () => bag.close()
document.querySelector('#edit-bag').onclick = () => { renderBag(); next.focus() }
updateCart()
