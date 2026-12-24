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
    const text = (item.dataset.options + " " + item.dataset.category + ' ' + item.querySelector('h2').textContent + ' ' + item.querySelector('small').textContent).toLowerCase()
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
const catalog = {
  'Clumping Tofu Cat Litter': ['Unscented plant-based pellets for everyday litter box refills.', '6 L|12 L'],
  'Lavender Tofu Cat Litter': ['Fine tofu pellets with a lavender scent in a resealable bag.', '6 L|12 L'],
  'Low-entry Litter Tray': ['An open cat tray with a lowered front and raised sides.', '42 × 32 cm|52 × 40 cm', 'Peach|Mint|Sand'],
  'Slotted Litter Scoop': ['Wide slots sift loose pellets back into the tray. Hang it by the handle after use.', '26 cm', 'Mint|Peach'],
  'Paw Charm Dog Collar': ['An adjustable stitched collar with a gold-tone buckle and enamel paw charm. Sizes show neck circumference.', '28–38 cm|38–48 cm|48–58 cm', 'Teal|Rose pink|Navy'],
  'Classic Buckle Dog Collar': ['Contrast stitching and a rounded buckle on a plain adjustable band. Choose by neck circumference.', '32–42 cm|42–52 cm', 'Tangerine|Tan|Teal'],
  'Bell Cat Collar': ['A slim stitched band with a small gold-tone bell. Sizes show neck circumference.', '19–27 cm|24–32 cm', 'Rose pink|Mint|Lavender'],
  'Braided Dog Leash': ['Woven rope with a wrist loop and a swivel clip for attaching to a harness.', '1.5 m|2 m', 'Denim blue|Teal|Tangerine'],
  'Ceramic Feeding Dish': ['A round stoneware bowl with a wide base for food or water.', '450 ml|750 ml', 'Sage|Sand|Rose pink'],
  'Maze Slow Feeder': ['Raised channels divide kibble into a winding path. Sizes refer to bowl diameter.', '20 cm|25 cm', 'Orange|Teal'],
  'Twin Ceramic Bowls': ['Two removable ceramic dishes on a raised bamboo stand. Capacity is per dish.', '2 × 350 ml|2 × 600 ml', 'Ivory|Sage'],
  'Collapsible Travel Bowl': ['A flexible silicone bowl that folds flat and clips onto a bag.', '500 ml|750 ml', 'Blue|Orange|Mint'],
  'Chicken & Rice Dog Kibble': ['Dry chicken and rice kibble for adult dogs in a stand-up pouch.', '1.5 kg|3 kg'],
  'Tuna in Gravy': ['Tuna pieces in gravy for adult cats. Choose a single can or a six-pack.', '85 g|6 × 85 g'],
  'Mini Bone Biscuits': ['Crunchy bone-shaped dog treats in a reusable screw-top jar.', '250 g|500 g'],
  'Salmon Cat Bites': ['Bite-sized salmon treats for cats in a resealable pouch.', '60 g|120 g'],
  'Teddy Bear Plush': ['A soft plush companion with floppy ears and stitched paws for supervised play.', '18 cm|28 cm', 'Caramel|Ivory'],
  'Knotted Cotton Tug': ['A braided cotton rope with a large knot at each end for tug games.', '25 cm|35 cm', 'Teal & orange|Blue & ivory'],
  'Felt Mouse': ['A little plush mouse with oversized ears and a cord tail for batting and chasing.', '8 cm', 'Gray|Ivory'],
  'Birthday Treat Box': ['A ribbon-wrapped selection of paw and bone biscuits for dogs.', '5 pieces|10 pieces', 'Orange|Teal']
}
const palette = {
  Teal:'#14736e', Mint:'#9adac8', Sage:'#b7bf8c', Sand:'#d8bb95', Peach:'#ffbc98',
  'Rose pink':'#f4a1ab', Navy:'#263756', Tangerine:'#e96924', Tan:'#b67c4d',
  Lavender:'#c9a6da', Blue:'#527fa6', 'Denim blue':'#41688e', Orange:'#fa842e',
  Ivory:'#fff5de', Caramel:'#be8154', Gray:'#999592',
  'Teal & orange':'linear-gradient(135deg,#14736e 50%,#fa842e 50%)',
  'Blue & ivory':'linear-gradient(135deg,#527fa6 50%,#fff5de 50%)'
}
const products = []
const listings = items.map(item => {
  const title = item.querySelector('h2').textContent
  const [description, sizeList, colorList] = catalog[title]
  const sizes = sizeList.split('|')
  const colors = colorList ? colorList.split('|') : ['']
  const variants = sizes.map((size,i) => colors.map(color => {
    const factor = size.startsWith('6 ×') ? 5.5 : /kg| g$| L$|pieces/.test(size) ? 1.85 : 1 + .25*i
    const price = Math.round(Number(item.dataset.price) * (i ? factor : 1))
    const name = [title,size,color].filter(Boolean).join(' · ')
    const variant = {item,name,price,qty:0,legacy:i===0 && color===colors[0] ? title : null}
    products.push(variant)
    return variant
  }))
  item.dataset.options = sizes.concat(colors).join(' ')
  return {item,title,description,sizes,colors,variants}
})
try {
  const saved = JSON.parse(localStorage.getItem(key) || '{}')
  for (const p of products) {
    const n = saved[p.name] ?? saved[p.legacy]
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
    subtotal.textContent = ''
    lines.textContent = method + ' · No order was sent or payment taken.'
    next.textContent = 'Continue shopping'
    next.onclick = () => bag.close()
  }
}
const detail = document.querySelector('#details')
const buy = document.querySelector('#buy')
document.querySelector('#dismiss').onclick = () => detail.close()

function showProduct({item,title,description,sizes,colors,variants}) {
  let size = 0, color = 0
  const options = document.querySelector('#options')
  const photo = document.querySelector('#large-photo')
  photo.replaceChildren(item.querySelector('.photo').cloneNode())
  if (colors[0]) {
    const caption = document.createElement('small')
    caption.textContent = 'Shown in ' + colors[0]
    photo.append(caption)
  }
  document.querySelector('#department').textContent = item.dataset.category + ' · Preview'
  document.querySelector('#product-name').textContent = title
  document.querySelector('#description').textContent = description
  function update() {
    const current = variants[size][color]
    document.querySelector('#unit-price').textContent = '₱' + current.price.toLocaleString('en-PH')
    buy.disabled = current.qty >= 99
    buy.textContent = buy.disabled ? 'Cart limit reached' : 'Add to cart'
  }
  function choices(label,values,select) {
    const group = document.createElement('fieldset')
    const legend = document.createElement('legend')
    legend.textContent = label
    group.append(legend)
    values.forEach((value,i) => {
      const choice = button(value, () => {
        group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b === choice)))
        select(i)
        update()
      },group)
      choice.setAttribute('aria-pressed',String(i === 0))
      if (label === 'Color') choice.style.setProperty('--swatch',palette[value])
    })
    options.append(group)
  }
  options.replaceChildren()
  choices('Size',sizes,i => {size=i})
  if (colors[0]) choices('Color',colors,i => {color=i})
  update()
  buy.onclick = () => {
    variants[size][color].qty++
    updateCart()
    detail.close()
    openBag.click()
  }
  detail.showModal()
  detail.scrollTop = 0
}
for (const listing of listings) {
  const view = button('View details', () => showProduct(listing), listing.item)
  view.className = 'add-item'
  view.setAttribute('aria-label','View details for ' + listing.title)
  view.setAttribute('aria-haspopup','dialog')
}
openBag.onclick = () => { renderBag(); bag.showModal() }
openBag.hidden = false
document.querySelector('#close-bag').onclick = () => bag.close()
document.querySelector('#edit-bag').onclick = () => { renderBag(); next.focus() }
updateCart()
