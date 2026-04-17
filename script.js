const INITIAL_STATE = {
  title: 'Ship the testable todo card',
  description:
    'Semantic markup, exact data-testid values, keyboard support, and a polite live region for the countdown hint. This stage extends the original card with editing, richer status control, responsive behavior, and more explicit overdue states so the component feels more app-like while remaining a single self-contained todo card.',
  status: 'In Progress',
  priority: 'Medium',
  dueIso: '2026-04-16T18:00:00.000Z',
}

const STATUS_CLASS_MAP = {
  Pending: 'pending',
  'In Progress': 'in-progress',
  Done: 'done',
}

const PRIORITY_CLASS_MAP = {
  Low: 'low',
  Medium: 'medium',
  High: 'high',
}

const MS_MINUTE = 60_000
const MS_HOUR = 60 * MS_MINUTE
const MS_DAY = 24 * MS_HOUR
const DESCRIPTION_COLLAPSE_LENGTH = 140
const TIME_UPDATE_INTERVAL_MS = 45_000
const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

function $(sel) {
  const el = document.querySelector(sel)
  if (!el) throw new Error(`Missing element: ${sel}`)
  return el
}

function startOfDay(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function calendarDayDiff(now, due) {
  return Math.floor((startOfDay(due).getTime() - startOfDay(now).getTime()) / MS_DAY)
}

function pluralize(value, unit) {
  return `${value} ${value === 1 ? unit : `${unit}s`}`
}

function formatDueDateLabel(due) {
  const formatted = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(due)

  return `Due ${formatted}`
}

function getTimeRemainingHint(now, due) {
  const diff = due.getTime() - now.getTime()
  const abs = Math.abs(diff)

  if (abs < MS_MINUTE) return 'Due now!'

  if (diff < 0) {
    const overdue = -diff
    const days = Math.floor(overdue / MS_DAY)
    if (days >= 1) return `Overdue by ${pluralize(days, 'day')}`

    const hours = Math.floor(overdue / MS_HOUR)
    if (hours >= 1) return `Overdue by ${pluralize(hours, 'hour')}`

    const minutes = Math.max(1, Math.floor(overdue / MS_MINUTE))
    return `Overdue by ${pluralize(minutes, 'minute')}`
  }

  const days = calendarDayDiff(now, due)
  if (days >= 1) return `Due in ${pluralize(days, 'day')}`

  const hoursLeft = Math.floor(diff / MS_HOUR)
  if (hoursLeft >= 1) return `Due in ${pluralize(hoursLeft, 'hour')}`

  const minutesLeft = Math.max(1, Math.ceil(diff / MS_MINUTE))
  return `Due in ${pluralize(minutesLeft, 'minute')}`
}

function formatDateTimeInputValue(isoString) {
  const date = new Date(isoString)
  const localTime = date.getTime() - date.getTimezoneOffset() * MS_MINUTE
  return new Date(localTime).toISOString().slice(0, 16)
}

function getFocusableElements(container) {
  return [...container.querySelectorAll(FOCUSABLE_SELECTOR)].filter(
    (element) => !element.disabled && !element.hidden
  )
}

function main() {
  const state = {
    ...INITIAL_STATE,
    isEditing: false,
    isExpanded: false,
  }

  let editSnapshot = null
  let timeIntervalId = null

  const cardEl = $('[data-testid="test-todo-card"]')
  const titleEl = $('[data-testid="test-todo-title"]')
  const descriptionEl = $('[data-testid="test-todo-description"]')
  const priorityEl = $('[data-testid="test-todo-priority"]')
  const priorityIndicatorEl = $('[data-testid="test-todo-priority-indicator"]')
  const statusEl = $('[data-testid="test-todo-status"]')
  const checkboxEl = $('[data-testid="test-todo-complete-toggle"]')
  const statusControlEl = $('[data-testid="test-todo-status-control"]')
  const dueLabelEl = $('[data-testid="test-todo-due-date"]')
  const timeRemainingEl = $('[data-testid="test-todo-time-remaining"]')
  const overdueIndicatorEl = $('[data-testid="test-todo-overdue-indicator"]')
  const expandToggleEl = $('[data-testid="test-todo-expand-toggle"]')
  const collapsibleEl = $('[data-testid="test-todo-collapsible-section"]')
  const editButtonEl = $('[data-testid="test-todo-edit-button"]')
  const deleteButtonEl = $('[data-testid="test-todo-delete-button"]')
  const editFormEl = $('[data-testid="test-todo-edit-form"]')
  const editTitleInputEl = $('[data-testid="test-todo-edit-title-input"]')
  const editDescriptionInputEl = $('[data-testid="test-todo-edit-description-input"]')
  const editPrioritySelectEl = $('[data-testid="test-todo-edit-priority-select"]')
  const editDueDateInputEl = $('[data-testid="test-todo-edit-due-date-input"]')
  const saveButtonEl = $('[data-testid="test-todo-save-button"]')
  const cancelButtonEl = $('[data-testid="test-todo-cancel-button"]')

  function isDescriptionCollapsible() {
    return state.description.trim().length > DESCRIPTION_COLLAPSE_LENGTH
  }

  function syncTimeUI() {
    const due = new Date(state.dueIso)
    const now = new Date()
    const completed = state.status === 'Done'
    const overdue = !completed && due.getTime() < now.getTime()
    const dueIso = due.toISOString()

    dueLabelEl.dateTime = dueIso
    dueLabelEl.textContent = formatDueDateLabel(due)
    timeRemainingEl.dateTime = dueIso
    timeRemainingEl.textContent = completed ? 'Completed' : getTimeRemainingHint(now, due)

    overdueIndicatorEl.hidden = !overdue
    cardEl.classList.toggle('is-overdue', overdue)
  }

  function restartTimer() {
    if (timeIntervalId) {
      clearInterval(timeIntervalId)
      timeIntervalId = null
    }

    syncTimeUI()

    if (state.status !== 'Done') {
      timeIntervalId = window.setInterval(syncTimeUI, TIME_UPDATE_INTERVAL_MS)
    }
  }

  function syncExpandUI() {
    const canCollapse = isDescriptionCollapsible()
    const expanded = canCollapse ? state.isExpanded : true

    expandToggleEl.hidden = !canCollapse
    expandToggleEl.setAttribute('aria-expanded', String(expanded))
    expandToggleEl.textContent = expanded ? 'Collapse description' : 'Expand description'
    collapsibleEl.classList.toggle('is-collapsed', canCollapse && !expanded)
  }

  function syncPriorityUI() {
    const priorityClass = PRIORITY_CLASS_MAP[state.priority]

    priorityEl.textContent = state.priority
    priorityEl.className = `badge badge--${priorityClass}`
    priorityIndicatorEl.className = `todo-card__priority-indicator todo-card__priority-indicator--${priorityClass}`

    cardEl.dataset.priority = priorityClass
  }

  function syncStatusUI() {
    const statusClass = STATUS_CLASS_MAP[state.status]
    const completed = state.status === 'Done'

    statusEl.textContent = state.status
    statusControlEl.value = state.status
    checkboxEl.checked = completed
    titleEl.classList.toggle('is-completed', completed)
    cardEl.dataset.status = statusClass
  }

  function syncContentUI() {
    titleEl.textContent = state.title
    descriptionEl.textContent = state.description

    if (!isDescriptionCollapsible()) {
      state.isExpanded = false
    }
  }

  function syncEditFormValues() {
    editTitleInputEl.value = state.title
    editDescriptionInputEl.value = state.description
    editPrioritySelectEl.value = state.priority
    editDueDateInputEl.value = formatDateTimeInputValue(state.dueIso)
  }

  function render() {
    syncContentUI()
    syncPriorityUI()
    syncStatusUI()
    syncExpandUI()
    restartTimer()
  }

  function closeEditMode() {
    state.isEditing = false
    editFormEl.hidden = true
    editButtonEl.hidden = false
    deleteButtonEl.hidden = false
    editButtonEl.focus()
  }

  function openEditMode() {
    editSnapshot = {
      title: state.title,
      description: state.description,
      priority: state.priority,
      dueIso: state.dueIso,
    }

    state.isEditing = true
    syncEditFormValues()
    editFormEl.hidden = false
    editButtonEl.hidden = true
    deleteButtonEl.hidden = true
    editTitleInputEl.focus()
  }

  function trapFocus(event) {
    if (event.key !== 'Tab' || editFormEl.hidden) return

    const focusableElements = getFocusableElements(editFormEl)
    if (focusableElements.length === 0) return

    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault()
      lastElement.focus()
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault()
      firstElement.focus()
    }
  }

  expandToggleEl.addEventListener('click', () => {
    state.isExpanded = !state.isExpanded
    syncExpandUI()
  })

  checkboxEl.addEventListener('change', () => {
    state.status = checkboxEl.checked ? 'Done' : 'Pending'
    render()
  })

  statusControlEl.addEventListener('change', () => {
    state.status = statusControlEl.value
    render()
  })

  editButtonEl.addEventListener('click', openEditMode)

  cancelButtonEl.addEventListener('click', () => {
    if (editSnapshot) {
      state.title = editSnapshot.title
      state.description = editSnapshot.description
      state.priority = editSnapshot.priority
      state.dueIso = editSnapshot.dueIso
    }

    render()
    closeEditMode()
  })

  editFormEl.addEventListener('submit', (event) => {
    event.preventDefault()
    const parsedDueDate = new Date(editDueDateInputEl.value)
    const nextDueIso = Number.isNaN(parsedDueDate.getTime())
      ? state.dueIso
      : parsedDueDate.toISOString()

    state.title = editTitleInputEl.value.trim() || INITIAL_STATE.title
    state.description =
      editDescriptionInputEl.value.trim() || INITIAL_STATE.description
    state.priority = editPrioritySelectEl.value
    state.dueIso = nextDueIso

    render()
    closeEditMode()
  })

  editFormEl.addEventListener('keydown', trapFocus)

  deleteButtonEl.addEventListener('click', () => {
    console.log('delete', state.title)
  })

  syncEditFormValues()
  saveButtonEl.type = 'submit'
  render()
}

main()
  
  
  