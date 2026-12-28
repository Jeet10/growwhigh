'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import BrandLogo from '../../app/BrandLogo'
import { THEMES, ThemeCard } from '../ledger/components/ThemeSwitcher'
import {
  datePresetOptions,
  formatDate,
  formatFilterDate,
  formatMoney,
  formatRelativeRestoreWindow,
  getOrgLabel,
  toDateTimeLocalValue,
  typeFilterOptions,
} from '../ledger/utils/ledgerUtils'

const ICONS = {
  home: 'M3 11.5 12 4l9 7.5M5.5 9.8V20h13V9.8M10 20v-5.5h4V20',
  ledger: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  members: 'M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 20v-1.5a4 4 0 0 0-3-3.8M15.5 4.2a3.5 3.5 0 0 1 0 6.6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  filter: 'M4 6h16M7 12h10M10 18h4',
  refresh: 'M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6',
  trash: 'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13',
  in: 'M17 7 7 17M7 9v8h8',
  out: 'M7 17 17 7M9 7h8v8',
  chevron: 'm9 6 6 6-6 6',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4M15.5 9h.01',
}

const Icon = ({ name, size = 22 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={name === 'more' ? 3 : 1.9} strokeLinecap="round" strokeLinejoin="round">
    <path d={ICONS[name]} />
  </svg>
)

const TABS = [
  { id: 'home', label: 'Home' },
  { id: 'ledger', label: 'Ledger' },
  { id: 'members', label: 'Members' },
  { id: 'more', label: 'More' },
]

const getInitial = name => (name || '?').trim().charAt(0).toUpperCase()

const getDayLabel = value => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'No date'
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === new Date().toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

const formatTime = value => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString('en-IN', { timeStyle: 'short' })
}

function Sheet({ title, onClose, children }) {
  return (
    <div className="modal-overlay" onClick={event => event.target === event.currentTarget && onClose()}>
      <div className="card edit-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="m-sheet-head">
          <h2>{title}</h2>
          <button type="button" className="m-icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function TransactionRow({ transaction, selecting, selected, onPress, showDate }) {
  const when = transaction.transaction_date || transaction.created_at
  const isIn = transaction.type === 'in'
  return (
    <button type="button" className={`m-row ${selected ? 'selected' : ''}`} onClick={onPress} aria-pressed={selecting ? selected : undefined}>
      {selecting ? (
        <span className={`m-check ${selected ? 'on' : ''}`} aria-hidden="true">{selected ? '✓' : ''}</span>
      ) : (
        <span className={`m-row-icon ${isIn ? 'credit' : 'debit'}`}>
          <Icon name={isIn ? 'in' : 'out'} size={18} />
        </span>
      )}
      <span className="m-row-main">
        <strong>{transaction.member_name || 'Unknown'}</strong>
        <small>{transaction.note || (isIn ? 'Cash in' : 'Cash out')}</small>
        {transaction.last_restored_at && <small>{formatRelativeRestoreWindow(transaction.last_restored_at)}</small>}
      </span>
      <span className="m-row-side">
        <strong className={isIn ? 'm-in' : 'm-out'}>
          {isIn ? '+' : '−'}
          {formatMoney(transaction.amount)}
        </strong>
        <small>{showDate ? formatDate(when) : formatTime(when)}</small>
      </span>
    </button>
  )
}

// Phone layout for the Android app. All state and data access stays in app/page.js.
export default function MobileApp({ app }) {
  const [tab, setTab] = useState('home')
  const [sheet, setSheet] = useState(null)
  const [selecting, setSelecting] = useState(false)
  const [busy, setBusy] = useState(false)
  const contentRef = useRef(null)

  const { currentUser, summary, transactions, members, filters, loading } = app

  const changeTab = nextTab => {
    setTab(nextTab)
    setSelecting(false)
    contentRef.current?.scrollTo(0, 0)
  }

  // Android back: close the topmost layer, then return to Home, then leave the app.
  const goBackRef = useRef(null)
  goBackRef.current = () => {
    if (app.closeTopOverlay()) return true
    if (sheet) {
      setSheet(null)
      return true
    }
    if (selecting) {
      setSelecting(false)
      return true
    }
    if (tab !== 'home') {
      changeTab('home')
      return true
    }
    return false
  }

  useEffect(() => {
    const onBack = event => {
      if (goBackRef.current()) event.preventDefault()
    }
    window.addEventListener('app:back', onBack)
    return () => window.removeEventListener('app:back', onBack)
  }, [])

  const groupedTransactions = useMemo(() => {
    const groups = []
    transactions.forEach(transaction => {
      const label = getDayLabel(transaction.transaction_date || transaction.created_at)
      const lastGroup = groups[groups.length - 1]
      if (lastGroup?.label === label) lastGroup.items.push(transaction)
      else groups.push({ label, items: [transaction] })
    })
    return groups
  }, [transactions])

  const runBusy = async action => {
    if (busy) return
    setBusy(true)
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }

  const saveTransaction = type => runBusy(() => app.addTransaction(type, () => setSheet(null)))

  const filterBanner = app.activeFilterCount > 0 && (
    <div className="m-filter-banner">
      <span>
        Filtered: {[
          filters.datePreset !== 'all' && app.filterSummaryLabel,
          filters.type !== 'all' && typeFilterOptions.find(option => option.value === filters.type)?.label,
          filters.memberName !== 'all' && filters.memberName,
          filters.note.trim() && `“${filters.note.trim()}”`,
        ].filter(Boolean).join(' · ')}
      </span>
      <button type="button" onClick={app.clearFilters}>Clear</button>
    </div>
  )

  const emptyState = (
    <div className="m-empty">
      <p>
        {loading
          ? 'Loading transactions...'
          : app.activeFilterCount > 0
            ? 'No transactions matched the current filters.'
            : 'No cash movements yet. Tap + to add your first one.'}
      </p>
    </div>
  )

  const allSelected = transactions.length > 0 && app.selectedIds.length === transactions.length

  return (
    <div className="m-app">
      <header className="m-topbar">
        {tab === 'home' ? (
          <BrandLogo compact />
        ) : (
          <h1>{TABS.find(item => item.id === tab).label}</h1>
        )}
        <button type="button" className="m-icon-btn" onClick={app.refresh} aria-label="Refresh" disabled={loading}>
          <span className={loading ? 'm-spin' : ''}><Icon name="refresh" /></span>
        </button>
      </header>

      <main className="m-content" ref={contentRef}>
        {tab === 'home' && (
          <>
            {filterBanner}
            <section className="m-hero">
              <span>Cash balance</span>
              <strong>{formatMoney(summary.currentBalance)}</strong>
              <small>
                Opening {formatMoney(summary.openingBalance)}
                {app.activeRange.startDate ? ` before ${formatFilterDate(app.activeRange.startDate)}` : ''} · {summary.transactionCount} records
              </small>
              <div className="m-hero-split">
                <div>
                  <span><Icon name="in" size={14} /> Cash in</span>
                  <strong>{formatMoney(summary.totalIn)}</strong>
                </div>
                <div>
                  <span><Icon name="out" size={14} /> Cash out</span>
                  <strong>{formatMoney(summary.totalOut)}</strong>
                </div>
              </div>
            </section>
            <div className="m-section-head">
              <h2>Recent</h2>
              {transactions.length > 0 && <button type="button" onClick={() => changeTab('ledger')}>See all</button>}
            </div>
            {transactions.length === 0 ? emptyState : (
              <div className="m-list">
                {transactions.slice(0, 6).map(transaction => (
                  <TransactionRow key={transaction.id} transaction={transaction} showDate onPress={() => app.editTransaction(transaction)} />
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'ledger' && (
          <>
            <div className="m-toolbar">
              <input
                type="search"
                placeholder="Search notes"
                aria-label="Search notes"
                value={filters.note}
                onChange={event => filters.setNote(event.target.value)}
              />
              <button type="button" className="m-icon-btn" onClick={() => setSheet('filters')} aria-label="Filters">
                <Icon name="filter" />
                {app.activeFilterCount > 0 && <i className="m-dot" />}
              </button>
              <button type="button" className="m-icon-btn" onClick={() => setSheet('export')} aria-label="Export">
                <Icon name="share" />
              </button>
            </div>
            {filterBanner}
            {transactions.length === 0 ? emptyState : (
              <>
                <div className="m-section-head">
                  <span>{summary.transactionCount} records</span>
                  <button type="button" onClick={() => setSelecting(value => !value)}>{selecting ? 'Done' : 'Select'}</button>
                </div>
                {groupedTransactions.map((group, index) => (
                  <section key={`${group.label}-${index}`}>
                    <h3 className="m-day">{group.label}</h3>
                    <div className="m-list">
                      {group.items.map(transaction => (
                        <TransactionRow
                          key={transaction.id}
                          transaction={transaction}
                          selecting={selecting}
                          selected={app.selectedIds.includes(transaction.id)}
                          onPress={() => (selecting ? app.toggleSelection(transaction.id) : app.editTransaction(transaction))}
                        />
                      ))}
                    </div>
                  </section>
                ))}
                {app.hasMore && (
                  <button type="button" className="secondary m-wide" onClick={app.loadMore} disabled={app.loadingMore}>
                    {app.loadingMore ? 'Loading...' : `Load older records (${transactions.length} of ${app.totalCount})`}
                  </button>
                )}
              </>
            )}
          </>
        )}

        {tab === 'members' && (
          <>
            <form
              className="m-toolbar"
              onSubmit={event => {
                event.preventDefault()
                runBusy(app.addMember)
              }}
            >
              <input
                type="text"
                placeholder="New member name"
                aria-label="New member name"
                value={app.newMember}
                onChange={event => app.setNewMember(event.target.value)}
              />
              <button className="primary" type="submit" disabled={busy}>Add</button>
            </form>
            {members.length === 0 ? (
              <div className="m-empty"><p>No members yet. Add one to start tracking entries.</p></div>
            ) : (
              <div className="m-list">
                {members.map(member => (
                  <div key={member.name} className="m-row">
                    <span className="m-avatar">{getInitial(member.name)}</span>
                    <span className="m-row-main"><strong>{member.name}</strong></span>
                    <button type="button" className="m-icon-btn m-danger" onClick={() => app.deleteMember(member.name)} aria-label={`Delete ${member.name}`}>
                      <Icon name="trash" size={20} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'more' && (
          <>
            <div className="m-profile">
              {app.orgLogoUrl ? <img src={app.orgLogoUrl} alt="Organization logo" /> : <span className="m-avatar">{getInitial(getOrgLabel(currentUser))}</span>}
              <div>
                <strong>{getOrgLabel(currentUser)}</strong>
                <small>{currentUser.email}</small>
              </div>
            </div>
            <div className="m-list">
              <button type="button" className="m-row" onClick={app.openProfile}>
                <span className="m-row-icon"><Icon name="image" size={18} /></span>
                <span className="m-row-main"><strong>Organization logo</strong></span>
                <Icon name="chevron" size={18} />
              </button>
              <button type="button" className="m-row" onClick={app.openDeletedHistory}>
                <span className="m-row-icon"><Icon name="history" size={18} /></span>
                <span className="m-row-main"><strong>Deleted history</strong></span>
                {app.deletedCount > 0 && <span className="badge">{app.deletedCount}</span>}
                <Icon name="chevron" size={18} />
              </button>
              <button type="button" className="m-row" onClick={app.signOut}>
                <span className="m-row-icon debit"><Icon name="logout" size={18} /></span>
                <span className="m-row-main"><strong>Sign out</strong></span>
              </button>
            </div>
            <div className="m-section-head"><h2>Theme</h2></div>
            <div className="m-themes">
              {THEMES.map(option => (
                <ThemeCard key={option.id} themeOption={option} active={option.id === app.theme} onSelect={() => app.setTheme(option.id)} />
              ))}
            </div>
          </>
        )}
      </main>

      {selecting ? (
        <div className="m-nav m-selection">
          <button type="button" className="secondary" onClick={app.toggleAll}>{allSelected ? 'Clear all' : 'Select all'}</button>
          <button type="button" className="danger" onClick={app.deleteSelected} disabled={app.selectedIds.length === 0}>
            Delete ({app.selectedIds.length})
          </button>
        </div>
      ) : (
        <nav className="m-nav" aria-label="Main">
          {TABS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={tab === item.id ? 'active' : ''}
              aria-current={tab === item.id ? 'page' : undefined}
              onClick={() => changeTab(item.id)}
              style={{ order: index < 2 ? 0 : 2 }}
            >
              <Icon name={item.id} />
              <span>{item.label}</span>
            </button>
          ))}
          <button type="button" className="m-fab" onClick={() => setSheet('add')} aria-label="Add transaction">
            <Icon name="plus" size={26} />
          </button>
        </nav>
      )}

      {sheet === 'add' && (
        <Sheet title="Add transaction" onClose={() => setSheet(null)}>
          <div className="m-amount">
            <span>₹</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder="0"
              aria-label="Amount"
              autoFocus
              value={app.amount}
              onChange={event => app.setAmount(event.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Member</label>
            {members.length === 0 ? (
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setSheet(null)
                  changeTab('members')
                }}
              >
                Add a member first
              </button>
            ) : (
              <div className="chip-list">
                {members.map(member => (
                  <button
                    key={member.name}
                    type="button"
                    className={app.selectedMemberName === member.name ? 'name-pill active' : 'name-pill'}
                    onClick={() => app.setSelectedMemberName(member.name)}
                  >
                    {member.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="m-note">Note</label>
            <input id="m-note" type="text" placeholder="Optional note" value={app.note} onChange={event => app.setNote(event.target.value)} />
            {app.noteSuggestions.length > 0 && (
              <div className="note-suggestion-list">
                {app.noteSuggestions.map(option => (
                  <button key={option.normalized} type="button" className="note-suggestion-chip" onClick={() => app.setNote(option.value)}>
                    {option.value}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="m-date">Date and time</label>
            <input
              id="m-date"
              type="datetime-local"
              value={app.transactionDate || toDateTimeLocalValue()}
              onChange={event => app.setTransactionDate(event.target.value)}
            />
          </div>
          <div className="button-group">
            <button type="button" className="cash-in" disabled={busy} onClick={() => saveTransaction('in')}>Cash In</button>
            <button type="button" className="cash-out" disabled={busy} onClick={() => saveTransaction('out')}>Cash Out</button>
          </div>
        </Sheet>
      )}

      {sheet === 'filters' && (
        <Sheet title="Filters" onClose={() => setSheet(null)}>
          <div className="form-group">
            <label>Type</label>
            <div className="chip-list">
              {typeFilterOptions.map(option => (
                <button key={option.value} type="button" className={filters.type === option.value ? 'name-pill active' : 'name-pill'} onClick={() => filters.setType(option.value)}>
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label>Date</label>
            <div className="chip-list">
              {datePresetOptions.map(option => (
                <button key={option.value} type="button" className={filters.datePreset === option.value ? 'name-pill active' : 'name-pill'} onClick={() => filters.setDatePreset(option.value)}>
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          {filters.datePreset === 'custom' && (
            <div className="m-dates">
              <div className="form-group">
                <label htmlFor="m-from">From</label>
                <input id="m-from" type="date" value={filters.startDate} onChange={event => filters.setStartDate(event.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="m-to">To</label>
                <input id="m-to" type="date" value={filters.endDate} onChange={event => filters.setEndDate(event.target.value)} />
              </div>
            </div>
          )}
          <div className="form-group">
            <label htmlFor="m-member">Member</label>
            <select id="m-member" value={filters.memberName} onChange={event => filters.setMemberName(event.target.value)}>
              <option value="all">All members</option>
              {members.map(member => <option key={member.name} value={member.name}>{member.name}</option>)}
            </select>
          </div>
          <div className="button-group">
            <button type="button" className="secondary" onClick={app.clearFilters}>Clear</button>
            <button type="button" className="primary" onClick={() => setSheet(null)}>Show {summary.transactionCount} records</button>
          </div>
        </Sheet>
      )}

      {sheet === 'export' && (
        <Sheet title="Export" onClose={() => setSheet(null)}>
          <p className="muted">
            Save or share the {transactions.length} transactions currently loaded
            {app.hasMore ? ` (of ${app.totalCount}). Load older records first to include them.` : '.'}
          </p>
          <div className="button-group">
            <button type="button" className="secondary" disabled={busy} onClick={() => runBusy(app.exportExcel)}>Excel</button>
            <button type="button" className="secondary" disabled={busy} onClick={() => runBusy(app.exportPdf)}>PDF</button>
          </div>
        </Sheet>
      )}

      {app.overlays}
    </div>
  )
}
