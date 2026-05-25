import { useState, useRef, useEffect } from 'react'
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion'
import * as OpenCC from 'opencc-js'
import {
  Heart, MessageCircle, Bookmark, Send, Sparkles,
  Languages, Code2, Home, BookOpen, ChevronRight, ChevronLeft,
  NotebookPen, Share2, Trash2, PlusCircle, Tag, X, CheckCircle2,
  Save, Search, CloudUpload, Coffee, Utensils, Plane, Monitor, Ghost, Type,
  Target, Info, Zap, Smile, Brain, Star, SearchCheck, Archive, RefreshCw, Edit2, Download, Upload, Copy,
  HeartPulse, History, Wind, Laptop, AlertTriangle, Menu
} from 'lucide-react'

// iOS spring config
const IOS_SPRING = { type: 'spring', stiffness: 420, damping: 32, mass: 0.9 }
const IOS_SPRING_SOFT = { type: 'spring', stiffness: 280, damping: 26, mass: 1 }

const CATEGORIES = [
  { label: 'Tất cả', icon: <Languages size={14} />, color: '#6366f1' },
  { label: 'Ăn uống', icon: <Utensils size={14} />, color: '#fb923c' },
  { label: 'IT & Code', icon: <Monitor size={14} />, color: '#38bdf8' },
  { label: 'Đi lại', icon: <Plane size={14} />, color: '#4ade80' },
  { label: 'Cảm xúc', icon: <Sparkles size={14} />, color: '#f472b6' },
  { label: 'Lụm vặt', icon: <Ghost size={14} />, color: '#94a3b8' },
]

const DEFAULT_WORDS = [
  { id: 'd101', category: 'Ăn uống', traditional: '臭豆腐', simplified: '臭豆腐', pinyinTW: 'chòu dòu fǔ', pinyinCN: 'chòu dòu fu', meaning: 'Đậu phụ thối', example: '台灣的臭豆腐聞起來很臭，吃起來很香！', twNote: 'Đặc sản "linh hồn" chợ đêm Đài Loan.' },
  { id: 'd102', category: 'Ăn uống', traditional: '滷肉飯', simplified: '卤肉饭', pinyinTW: 'lǔ ròu fàn', pinyinCN: 'lǔ ròu fàn', meaning: 'Cơm thịt kho tàu', example: '我最喜歡吃滷肉飯。', twNote: 'Món ăn quốc dân rẻ mà ngon xỉu.' },
  { id: 'd103', category: 'Ăn uống', traditional: '珍珠奶茶', simplified: '珍珠奶茶', pinyinTW: 'zhēn zhū nǎi chá', pinyinCN: 'zhēn zhū nǎi chá', meaning: 'Trà sữa trân châu', example: '來台灣一定要喝珍珠奶茶。', twNote: 'Niềm tự hào của Đài Loan!' },
  { id: 'd104', category: 'Đi lại', traditional: '悠遊卡', simplified: '悠游卡', pinyinTW: 'yōu yóu kǎ', pinyinCN: 'yōu yóu kǎ', meaning: 'Thẻ EasyCard', example: '悠遊卡在台灣非常方便。', twNote: 'Chiếc thẻ quyền năng đi MRT/Bus.' },
  { id: 'd105', category: 'Cảm xúc', traditional: '麻煩', simplified: '麻烦', pinyinTW: 'má fán', pinyinCN: 'má fan', meaning: 'Phiền phức / Nhờ vả', example: '麻煩你幫 me 一下。', twNote: 'Dùng như "Excuse me" rất lịch sự.' },
  { id: 'd106', category: 'IT & Code', traditional: '程式碼', simplified: '代码', pinyinTW: 'chéng shì mǎ', pinyinCN: 'dài mǎ', meaning: 'Code', example: '這段程式碼有 bug。', twNote: 'Đài Loan dùng "程式".' }
]

const DIARY_TAGS = [
  { label: '🌸 Tâm sự', color: '#ff758c' },
  { label: '� Đau đớn', color: '#ef4444' },
  { label: '🏥 Sức khỏe', color: '#10b981' },
  { label: '�📖 Tiếng Trung', color: '#a1c4fd' },
  { label: '💻 IT & Code', color: '#96fbc4' },
  { label: '💭 Suy nghĩ', color: '#fbc2eb' },
  { label: '✨ Chia sẻ', color: '#ffd6a5' },
  { label: '💪 Hy vọng', color: '#f59e0b' },
]

const DIARY_KEY = 'tuyet-diary'
const WORDS_KEY = 'tuyet-words'
const POSTS_KEY = 'tuyet-posts'
const DRAFT_WORD = 'tuyet-draft-word'
const DRAFT_DIARY = 'tuyet-draft-diary'
const TAB_KEY = 'tuyet-active-tab'
const PINNED_KEY = 'tuyet-pinned-notes'
const TRASH_KEY = 'tuyet-trash-bin'

const loadFromLS = (key) => { 
  try { 
    const v = localStorage.getItem(key); 
    if (!v) return null;
    return JSON.parse(v);
  } catch (e) { 
    console.error(`Lỗi đọc kho ${key}:`, e);
    return null; 
  } 
}

const saveToLS = (key, val) => {
  try {
    // 🛡️ GUARDIAN: Chặn đứng âm mưu ghi đè dữ liệu rỗng lên các hòm quan trọng
    const protectedKeys = [DIARY_KEY, WORDS_KEY, POSTS_KEY];
    if (protectedKeys.includes(key) && Array.isArray(val) && val.length === 0) {
       const existing = loadFromLS(key);
       if (existing && existing.length > 0) {
         console.error(`[Guardian] CẢNH BÁO: Phát hiện ý định xóa sạch kho ${key}. Muội đã ngăn chặn thành công! 🛡️`);
         return; 
       }
    }
    localStorage.setItem(key, JSON.stringify(val));
    // Tự động tạo bản sao dự phòng
    if (protectedKeys.includes(key) && val && val.length > 0) {
      localStorage.setItem(`${key}-backup`, JSON.stringify(val));
    }
  } catch (e) {
    console.error(`Lỗi ghi kho ${key}:`, e);
  }
}

const loadFromSS = (key) => { try { const v = sessionStorage.getItem(key); return v ? JSON.parse(v) : null } catch { return null } }
const saveToSS = (key, val) => sessionStorage.setItem(key, JSON.stringify(val))

const loadDiary = () => {
  const primary = loadFromLS(DIARY_KEY);
  if ((!primary || primary.length === 0)) {
    const backup = loadFromLS(`${DIARY_KEY}-backup`);
    if (backup && backup.length > 0) {
      console.log(`[Cứu hộ] Đã tự động khôi phục Nhật ký từ bản dự phòng ngầm! 🚑`);
      return backup;
    }
  }
  return primary || [];
}

const loadWords = () => {
  const primary = loadFromLS(WORDS_KEY);
  if ((!primary || primary.length === 0)) {
    const backup = loadFromLS(`${WORDS_KEY}-backup`);
    if (backup && backup.length > 0) {
      console.log(`[Cứu hộ] Đã tự động khôi phục Từ vựng từ bản dự phòng ngầm! 🚑`);
      return backup;
    }
  }
  return primary || [];
}

const loadPosts = () => {
  const primary = loadFromLS(POSTS_KEY);
  if (!primary || primary.length === 0) {
    const backup = loadFromLS(`${POSTS_KEY}-backup`);
    if (backup && backup.length > 0) return backup;
    return [{ id: 1, author: 'PanPan', timestamp: Date.now() - 3600000, tag: 'Tâm sự', text: 'Chào Tuyết tỷ xinh đẹp! Hôm nay tỷ có muốn tâm sự gì honggg?', likes: 20, commentsList: [] }];
  }
  return primary;
}
const loadTrash = () => loadFromLS(TRASH_KEY) || []
// eslint-disable-next-line no-unused-vars
const formatDate = (iso) => new Date(iso).toLocaleDateString('vi-VN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const getTimeAgo = (timestamp) => {
  if (!timestamp) return 'Vừa xong';
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / (1000 * 60));
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  return new Date(timestamp).toLocaleDateString('vi-VN');
};
const PINYIN_TONES = ['ā', 'á', 'ǎ', 'à', 'ē', 'é', 'ě', 'è', 'ī', 'í', 'ǐ', 'ì', 'ō', 'ó', 'ǒ', 'ò', 'ū', 'ú', 'ǔ', 'ù', 'ǖ', 'ǘ', 'ǚ', 'ǜ']

// ─── COMPONENT: PINNED SIDEBAR (TRỌNG TÂM) ───────────────────────────────────
function PinnedSidebar({ onExport, onImport }) {
  const [notes, setNotes] = useState(() => loadFromLS(PINNED_KEY) || [
    { id: 1, text: 'Học tiếng Trung đều đặn mỗi ngày nà 🌸' },
    { id: 2, text: 'Đừng để bị "Lan Man", hãy bám sát 3 ý chính nhé tỷ!' }
  ])
  const [newNote, setNewNote] = useState('')
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem('tuyet-user-email') || '')

  useEffect(() => { 
    saveToLS(PINNED_KEY, notes)
    localStorage.setItem('tuyet-user-email', userEmail)
  }, [notes, userEmail])

  const addNode = () => { if (!newNote.trim()) return; setNotes([{ id: Date.now(), text: newNote.trim() }, ...notes]); setNewNote('') }
  const removeNote = id => setNotes(notes.filter(n => n.id !== id))
  const fileRef = useRef(null)

  return (
    <aside className="feed-sidebar">
      <div className="sidebar-card pinned-notes">
        <div className="sidebar-header"><Target size={18} color="var(--red)" /><h3>Bảng Trọng Tâm</h3></div>
        <div className="pinned-list">
          <AnimatePresence>
            {notes.map(n => (
              <motion.div key={n.id} className="pinned-item" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                <span>{n.text}</span>
                <button onClick={() => removeNote(n.id)}><X size={12} /></button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <div className="pinned-add">
          <input placeholder="Ghi chú quan trọng..." value={newNote} onChange={e => setNewNote(e.target.value)} onKeyDown={e => e.key === 'Enter' && addNode()} />
          <button onClick={addNode}><PlusCircle size={14} /></button>
        </div>
      </div>
      <div className="sidebar-card">
        <div className="sidebar-header"><Info size={18} color="var(--blue)" /><h3>Góc Tâm Sự</h3></div>
        <p>Muội luôn ở đây nghe tỷ kể chuyện núi sông, trăng sao nà... 🌙</p>
      </div>
      <div className="sidebar-card" style={{ background: 'var(--bg-main)', border: '1px dashed var(--border)' }}>
        <div className="sidebar-header" style={{ marginBottom: '0.5rem' }}><Archive size={18} color="var(--text-soft)" /><h3>Sao lưu Dữ liệu</h3></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <button className="diary-action" style={{ padding: '0.4rem 0', justifyContent: 'center' }} onClick={onExport}><Download size={14} /> Tải về</button>
          <button className="diary-action" style={{ padding: '0.4rem 0', justifyContent: 'center' }} onClick={() => fileRef.current?.click()}><Upload size={14} /> Phục hồi</button>
        </div>
        <input type="file" ref={fileRef} style={{ display: 'none' }} accept=".panpan,.json" onChange={e => {
          if (e.target.files?.[0]) { onImport(e.target.files[0]); e.target.value = null; }
        }} />
        <div style={{ padding: '0.75rem', background: 'var(--blue-pale)', borderRadius: '8px', border: '1px solid var(--blue-mid)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <CloudUpload size={14} color="var(--blue-mid)" />
            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--blue-mid)' }}>Bảo vệ "trên mây"</span>
          </div>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>Tỷ nhấn <b>"Tải về"</b> rồi gửi file vào <b>{userEmail || 'Email'}</b> hoặc <b>Google Drive</b> để dù máy có hỏng cũng không mất báu vật nhó! ☁️🌸</p>
          <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <input 
              placeholder="Điền Email của tỷ vào đây nhó..." 
              value={userEmail} 
              onChange={e => setUserEmail(e.target.value)}
              style={{ fontSize: '0.65rem', padding: '0.2rem 0.4rem', borderRadius: '4px', border: '1px solid var(--blue-mid)', flex: 1, background: 'white', outline: 'none' }}
            />
          </div>
        </div>
      </div>
    </aside>
  )
}

function StudySidebar() {
  return (
    <aside className="feed-sidebar">
      <div className="sidebar-card">
        <div className="sidebar-header"><Languages size={18} color="var(--blue)" /><h3>Muội Học Tập</h3></div>
        <p>Tỷ cố lên! Một ngày lụm 3 từ, một tháng là tỷ thành cao thủ tiếng Trung luôn! 🧧✨</p>
      </div>
      <div className="sidebar-card pinned-notes">
        <div className="sidebar-header"><Brain size={18} color="var(--blue-mid)" /><h3>Mẹo cho Tỷ</h3></div>
        <ul className="todo-list" style={{ paddingLeft: '1.2rem', fontSize: '0.82rem', color: 'var(--text-soft)' }}>
          <li style={{ marginBottom: '0.5rem' }}>Dùng <i>"Phép thử âm thanh"</i>: Đọc to từ vừa học 3 lần tỷ nhé.</li>
          <li>Kết hợp hình ảnh lãng mạn cho dễ nhớ nà.</li>
        </ul>
      </div>
    </aside>
  )
}

function DiarySidebar() {
  return (
    <aside className="feed-sidebar">
      <div className="sidebar-card">
        <div className="sidebar-header"><NotebookPen size={18} color="var(--blue)" /><h3>Bản tin Cảm hứng</h3></div>
        <p>Viết nhật ký giúp tỷ sắp xếp lại những lộn xộn trong lòng. Muội sẽ giữ kín bí mật cho tỷ! 🤫🔒</p>
      </div>
      <div className="sidebar-card" style={{ background: 'var(--blue-pale)' }}>
        <div className="sidebar-header"><Sparkles size={18} color="var(--blue)" /><h3>Gợi ý nè</h3></div>
        <p style={{ fontSize: '0.8rem' }}>"Hôm nay điều gì làm tỷ mỉm cười?" - Hãy viết về điều đó nhé! 🌸</p>
      </div>
    </aside>
  )
}

// ─── COMPONENT: COMPOSE BOX ──────────────────────────────────────────────────
function ComposeBox({ onPost }) {
  const [text, setText] = useState('')
  const [tag, setTag] = useState('Tâm sự')
  const handlePost = () => { if (!text.trim()) return; onPost(text, tag); setText('') }
  return (
    <div className="compose-box">
      <div className="compose-top"><div className="compose-avatar">🌸</div><textarea className="compose-input" placeholder="Tâm sự gì đi tỷ..." value={text} onChange={e => setText(e.target.value)} rows={3} /></div>
      <div className="compose-bottom"><select className="tag-select" value={tag} onChange={e => setTag(e.target.value)}>{['Tâm sự', 'Hỏi đáp', 'Khoe lẹo'].map(t => <option key={t}>{t}</option>)}</select><button className="btn-post" onClick={handlePost} disabled={!text.trim()}><Send size={16} /> Đăng</button></div>
    </div>
  )
}

// ─── COMPONENT: POST CARD ────────────────────────────────────────────────────
function ConfessionCard({ post, onLike, onDelete, onUpdate, onComment, toastMessage, index }) {
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(post.text)
  const [showComments, setShowComments] = useState(false)
  const [commentText, setCommentText] = useState('')

  const handleSave = () => {
    if (!editText.trim()) return
    onUpdate(post.id, editText)
    setIsEditing(false)
  }

  const submitComment = () => {
    if (!commentText.trim()) return
    onComment(post.id, commentText)
    setCommentText('')
  }

  return (
    <motion.article layout className="post-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ ...IOS_SPRING_SOFT, delay: index * 0.05 }}>
      <div className="post-header"><div className="post-avatar">🌸</div><div className="post-meta"><span className="post-author">{post.author}</span><span className="post-time">{getTimeAgo(post.timestamp || (post.id > 1000000000000 ? post.id : null))}</span></div><span className="post-tag">{post.tag}</span></div>

      {isEditing ? (
        <div style={{ margin: '1rem 0', width: '100%' }}>
          <textarea className="compose-input" value={editText} onChange={e => setEditText(e.target.value)} rows={5} autoFocus style={{ width: '100%', background: 'var(--bg-main)', border: '1px solid var(--border)', padding: '0.75rem', borderRadius: '8px' }} />
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button className="diary-action" onClick={() => setIsEditing(false)}>Hủy</button>
            <button className="btn-post" onClick={handleSave}>Lưu</button>
          </div>
        </div>
      ) : (
        <p className="post-text">{post.text}</p>
      )}

      <div className="post-actions" style={{ justifyContent: 'space-between', width: '100%', display: 'flex' }}>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <motion.button className={`action-btn ${post.liked ? 'liked' : ''}`} onClick={() => onLike(post.id)} whileTap={{ scale: 1.3 }}><Heart size={16} fill={post.liked ? '#ff758c' : 'none'} color={post.liked ? '#ff758c' : 'currentColor'} /><span>{post.likes}</span></motion.button>
          <div className="action-btn" onClick={() => setShowComments(!showComments)} style={{ cursor: 'pointer' }}><MessageCircle size={16} /><span>{post.commentsList ? post.commentsList.length : (post.comments || 0)}</span></div>
          <button className="action-btn" onClick={() => { navigator.clipboard.writeText(post.text); toastMessage('Đã sao chép tâm sự! 💅') }} style={{ background: 'none', border: 'none', cursor: 'pointer' }} title="Chép Tâm Sự"><Copy size={16} /></button>
        </div>
        {!isEditing && (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="diary-action" style={{ color: 'var(--text)', border: 'none', background: 'none', cursor: 'pointer', padding: '0.25rem', opacity: 0.7 }} onClick={() => { setEditText(post.text); setIsEditing(true) }} title="Sửa Tâm Sự"><Edit2 size={16} /></button>
            <button className="diary-action delete" style={{ color: 'var(--red)', border: 'none', background: 'none', cursor: 'pointer', padding: '0.25rem', opacity: 0.7 }} onClick={() => onDelete(post.id)} title="Xóa Tâm Sự"><Trash2 size={16} /></button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showComments && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden', marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {post.commentsList && post.commentsList.length > 0 ? (
              post.commentsList.map(c => (
                <div key={c.id} style={{ display: 'flex', gap: '0.6rem', fontSize: '0.85rem' }}>
                  <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'var(--blue-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>🐰</div>
                  <div style={{ background: 'var(--bg-hover)', padding: '0.5rem 0.75rem', borderRadius: '12px', flex: 1 }}>
                    <div style={{ fontWeight: '500', color: 'var(--blue-mid)', marginBottom: '0.1rem' }}>{c.author}</div>
                    <div style={{ color: 'var(--text)', lineHeight: 1.4 }}>{c.text}</div>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-soft)', textAlign: 'center', fontStyle: 'italic' }}>Chưa có bình luận nào. Tỷ khai trương đi! 🌸</div>
            )}

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <input
                type="text"
                placeholder="Viết bình luận..."
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && submitComment()}
                style={{ flex: 1, padding: '0.5rem 1rem', borderRadius: '20px', border: '1px solid var(--border)', outline: 'none', fontSize: '0.85rem', background: 'var(--bg-main)' }}
              />
              <button onClick={submitComment} disabled={!commentText.trim()} style={{ background: 'var(--blue)', color: 'white', border: 'none', borderRadius: '20px', padding: '0 1rem', cursor: commentText.trim() ? 'pointer' : 'default', opacity: commentText.trim() ? 1 : 0.5 }}>Gửi</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  )
}

// ─── COMPONENT: TIẾNG TRUNG (VỚI TÍNH NĂNG ĐIỀN HỘ) ──────────────────────────
function ChineseSection({ searchQuery = '', onShareToDiary, toastMessage }) {
  const [subTab, setSubTab] = useState('vocab') // 'vocab' or 'listening'
  const [localWords, setLocalWords] = useState(loadWords)
  const [idx, setIdx] = useState(0)
  const [filterCat, setFilterCat] = useState('Tất cả')
  const [adding, setAdding] = useState(false)
  const [isDuplicate, setIsDuplicate] = useState(false)
  const [editingId, setEditingId] = useState(null)

  useEffect(() => { setIdx(0) }, [filterCat])

  const draft = loadFromLS(DRAFT_WORD)
  const [newTrad, setNewTrad] = useState(draft?.traditional || '')
  const [newSimp, setNewSimp] = useState(draft?.simplified || '')
  const [newPinTW, setNewPinTW] = useState(draft?.pinyinTW || '')
  const [newPinCN, setNewPinCN] = useState(draft?.pinyinCN || '')
  const [newMean, setNewMean] = useState(draft?.meaning || '')
  const [newCat, setNewCat] = useState(draft?.category || 'Cảm xúc')
  const [newNote, setNewNote] = useState(draft?.twNote || '')
  const [newExample, setNewExample] = useState(draft?.example || '')
  const [focusedInput, setFocusedInput] = useState(null)

  const allWords = [...DEFAULT_WORDS, ...localWords]

  useEffect(() => {
    if (!newTrad.trim()) { setIsDuplicate(false); return }
    const existing = allWords.find(w => w.traditional === newTrad.trim())
    if (existing) {
      setIsDuplicate(true)
      if (!newMean) {
        setNewSimp(existing.simplified); setNewPinTW(existing.pinyinTW); setNewPinCN(existing.pinyinCN); setNewMean(existing.meaning); setNewCat(existing.category); setNewNote(existing.twNote || ''); setNewExample(existing.example || '');
        toastMessage('Tỷ ơi, muội có từ này rồi nà! Muội đã "điền hộ" tỷ rồi nhé. ✨')
      }
    } else { setIsDuplicate(false) }
  }, [newTrad])

  useEffect(() => { if (newTrad || newMean) saveToLS(DRAFT_WORD, { traditional: newTrad, simplified: newSimp, pinyinTW: newPinTW, pinyinCN: newPinCN, meaning: newMean, category: newCat, twNote: newNote, example: newExample }) }, [newTrad, newSimp, newPinTW, newPinCN, newMean, newCat, newNote, newExample])
  useEffect(() => { if (draft?.traditional) setAdding(true) }, [])

  const handleAddWord = () => {
    if (!newTrad.trim() || !newMean.trim()) return
    const isEditing = editingId !== null
    const newEntry = { id: isEditing ? editingId : Date.now(), category: newCat, traditional: newTrad, simplified: newSimp || newTrad, pinyinTW: newPinTW, pinyinCN: newPinCN || newPinTW, meaning: newMean, twNote: newNote, example: newExample.trim() || `Tỷ vừa học từ "${newTrad}" thật giỏi!` }
    const next = [...localWords.filter(w => w.traditional !== newTrad.trim() && w.id !== editingId), newEntry]
    setLocalWords(next); saveToLS(WORDS_KEY, next);
    setNewTrad(''); setNewSimp(''); setNewPinTW(''); setNewPinCN(''); setNewMean(''); setNewNote(''); setNewExample(''); setAdding(false); setEditingId(null); localStorage.removeItem(DRAFT_WORD)
    toastMessage(isEditing || isDuplicate ? 'Đã cập nhật từ vựng cho tỷ rồi nhé! 🏮' : 'Đã thêm từ mới vào kho báu! 🏮')
  }

  const handleEditWord = (w) => {
    setNewTrad(w.traditional); setNewSimp(w.simplified); setNewPinTW(w.pinyinTW); setNewPinCN(w.pinyinCN); setNewMean(w.meaning); setNewCat(w.category); setNewNote(w.twNote || ''); setNewExample(w.example || '');
    setEditingId(w.id); setAdding(true); setIsDuplicate(false);
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCancelEdit = () => {
    setNewTrad(''); setNewSimp(''); setNewPinTW(''); setNewPinCN(''); setNewMean(''); setNewNote(''); setNewExample(''); setAdding(false); setEditingId(null);
  }

  const filteredWords = (filterCat === 'Tất cả' ? allWords : allWords.filter(w => w.category === filterCat))
    .filter(w => !searchQuery || w.traditional.toLowerCase().includes(searchQuery.toLowerCase()) || w.simplified.toLowerCase().includes(searchQuery.toLowerCase()) || w.meaning.toLowerCase().includes(searchQuery.toLowerCase()))

  const currentWord = filteredWords[idx] || DEFAULT_WORDS[0]

  return (
    <div className="chinese-section">
      <div className="section-header" style={{ justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-main)', padding: '0.3rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
          <button onClick={() => setSubTab('vocab')} style={{ padding: '0.5rem 1rem', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold', background: subTab === 'vocab' ? 'var(--blue)' : 'transparent', color: subTab === 'vocab' ? 'white' : 'var(--text-soft)', transition: 'all 0.2s' }}>🏮 Học Từ Vựng</button>
          <button onClick={() => setSubTab('listening')} style={{ padding: '0.5rem 1rem', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold', background: subTab === 'listening' ? '#f472b6' : 'transparent', color: subTab === 'listening' ? 'white' : 'var(--text-soft)', transition: 'all 0.2s' }}>👂 Luyện Nghe</button>
        </div>
        {subTab === 'vocab' && <button className="btn-post" onClick={() => editingId !== null ? handleCancelEdit() : setAdding(a => !a)}>{adding ? <X size={15} /> : <PlusCircle size={15} />} {editingId !== null ? 'Hủy sửa' : 'Lụm từ'}</button>}
      </div>

      {subTab === 'vocab' ? (
        <>
          <div className="section-header" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><Languages size={22} color="var(--blue)" /><h2>Lớp Học PanPan</h2></div>
          </div>
          <AnimatePresence>
            {adding && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="diary-form tone-form">
                {isDuplicate && !editingId && <div className="duplicate-alert"><SearchCheck size={14} /> Tỷ ơi, muội có từ này rồi nà!</div>}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ position: 'relative' }}>
                    <input className="diary-input-title" placeholder="Phồn thể" value={newTrad} onChange={e => setNewTrad(e.target.value)} />
                    <button className="auto-btn" onClick={() => { const c = OpenCC.Converter({ from: 't', to: 's' }); setNewSimp(c(newTrad)) }}><Sparkles size={12} /></button>
                  </div>
                  <input className="diary-input-title" placeholder="Giản thể" value={newSimp} onChange={e => setNewSimp(e.target.value)} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <input className="diary-input-title" placeholder="Pinyin TW" value={newPinTW} onFocus={() => setFocusedInput('tw')} onChange={e => setNewPinTW(e.target.value)} />
                  <input className="diary-input-title" placeholder="Pinyin CN" value={newPinCN} onFocus={() => setFocusedInput('cn')} onChange={e => setNewPinCN(e.target.value)} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: '1rem' }}>
                  <input className="diary-input-title" placeholder="Ý nghĩa" value={newMean} onChange={e => setNewMean(e.target.value)} />
                  <select className="tag-select" value={newCat} onChange={e => setNewCat(e.target.value)}>{CATEGORIES.filter(c => c.label !== 'Tất cả').map(c => <option key={c.label}>{c.label}</option>)}</select>
                </div>
                <input className="diary-input-title" placeholder="Ví dụ..." value={newExample} onChange={e => setNewExample(e.target.value)} />
                <textarea className="diary-input-body" placeholder="Ghi chú..." value={newNote} onChange={e => setNewNote(e.target.value)} rows={2} />
                <button className="btn-post" style={{ alignSelf: 'flex-end' }} onClick={handleAddWord}>{editingId !== null ? 'Lưu thay đổi' : 'Thêm vào kho'}</button>
              </motion.div>
            )}
          </AnimatePresence>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', margin: '1.5rem 0' }}>
            {CATEGORIES.map(c => <button key={c.label} className={`filter-pill ${filterCat === c.label ? 'active' : ''}`} onClick={() => setFilterCat(c.label)}>{c.label}</button>)}
          </div>

          {filteredWords.length > 0 ? (
            <>
              <div className="word-card">
                <span className="post-tag" style={{ position: 'absolute', top: '1.2rem', right: '1.2rem', opacity: 0.6 }}>{currentWord.category}</span>
                <div className="word-char"><div className="char-main">{currentWord.traditional}</div><div className="char-sub">({currentWord.simplified})</div></div>
                <div className="dual-pinyin"><div className="pinyin-item"><span>TW:</span> {currentWord.pinyinTW}</div>{currentWord.pinyinTW !== currentWord.pinyinCN && <div className="pinyin-item"><span>CN:</span> {currentWord.pinyinCN}</div>}</div>
                <div className="word-meaning">{currentWord.meaning}</div>
                <div className="word-example">{currentWord.example}</div>
                {currentWord.twNote && <div className="tw-note">💡 {currentWord.twNote}</div>}
                <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem' }}>
                  <button className="diary-action share" onClick={() => onShareToDiary(currentWord)}><Save size={14} /> Chép bài</button>
                  <button className="diary-action" style={{ background: 'var(--bg-hover)' }} onClick={() => handleEditWord(currentWord)}><Edit2 size={14} /> Sửa</button>
                </div>
              </div>
              <div className="word-nav"><button className="btn-nav" onClick={() => setIdx(i => (i - 1 + filteredWords.length) % filteredWords.length)}><ChevronLeft size={18} /></button><span className="word-counter">{idx + 1} / {filteredWords.length}</span><button className="btn-nav" onClick={() => setIdx(i => (i + 1) % filteredWords.length)}><ChevronRight size={18} /></button></div>
            </>
          ) : <p className="diary-empty">Chưa có từ nào tỷ ơi!</p>}
        </>
      ) : (
        <ListeningSection toastMessage={toastMessage} />
      )}
    </div>
  )
}

// ─── COMPONENT: LUYỆN NGHE (LISTENING PRACTICE) ──────────────────────────────
function ListeningSection({ toastMessage }) {
  const [dictation, setDictation] = useState('')
  const [isPracticing, setIsPracticing] = useState(false)
  const [startTime, setStartTime] = useState(null)
  const [keyword, setKeyword] = useState('')
  const [keywords, setKeywords] = useState([])

  const startPractice = () => {
    setIsPracticing(true)
    setStartTime(Date.now())
    toastMessage('Bắt đầu luyện nghe thôi tỷ ơi! Tai "mở" to ra nhó! 👂✨')
  }

  const stopPractice = () => {
    setIsPracticing(false)
    const duration = Math.round((Date.now() - startTime) / 1000 / 60)
    toastMessage(`Tỷ đã luyện được ${duration} phút rồi. Siêu quá! 🌸`)
  }

  const addKeyword = () => {
    if (!keyword.trim()) return
    setKeywords([...keywords, keyword.trim()])
    setKeyword('')
  }

  return (
    <div className="listening-section">
      <div className="section-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><Wind size={22} color="#f472b6" /><h2>Luyện Nghe Cùng Muội</h2></div>
        {!isPracticing ? (
          <button className="btn-post" style={{ background: '#f472b6' }} onClick={startPractice}><Zap size={15} /> Bắt đầu</button>
        ) : (
          <button className="btn-post" style={{ background: 'var(--text-soft)' }} onClick={stopPractice}><X size={15} /> Dừng luyện</button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '1.5rem', marginTop: '1.5rem' }}>
        <div className="dictation-area">
          <div className="sidebar-header" style={{ marginBottom: '1rem' }}><Edit2 size={18} color="#f472b6" /><h3>Hộp Chép Chính Tả (Dictation)</h3></div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-soft)', marginBottom: '1rem' }}>Tỷ cứ nghe một câu rồi gõ lại vào đây nhó. Không cần dịch nghĩa đâu tỷ! ✍️</p>
          <textarea 
            className="diary-input-body" 
            placeholder="Gõ Hán tự hoặc Pinyin tỷ nghe được..." 
            value={dictation} 
            onChange={e => setDictation(e.target.value)}
            rows={12}
            style={{ fontSize: '1rem', lineHeight: 1.6, background: '#fff9fb', border: '1px solid #fce7f3' }}
          />
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
            <button className="diary-action share" onClick={() => { navigator.clipboard.writeText(dictation); toastMessage('Đã chép nội dung luyện nghe! 💅') }}><Copy size={14} /> Sao chép</button>
            <button className="diary-action" style={{ background: 'var(--bg-hover)' }} onClick={() => setDictation('')}><Trash2 size={14} /> Xóa hết</button>
          </div>
        </div>

        <div className="listening-sidebar">
          <div className="sidebar-card" style={{ background: '#fdf2f8', border: '1px solid #fbcfe8' }}>
            <div className="sidebar-header"><Target size={18} color="#f472b6" /><h3>Từ Khóa "Săn Lùng"</h3></div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-soft)', marginBottom: '0.5rem' }}>Ghi lại các từ tỷ muốn "bắt" được trong bài nà:</p>
            <div className="pinned-add" style={{ marginBottom: '0.5rem' }}>
              <input placeholder="Thêm từ khóa..." value={keyword} onChange={e => setKeyword(e.target.value)} onKeyDown={e => e.key === 'Enter' && addKeyword()} style={{ fontSize: '0.8rem' }} />
              <button onClick={addKeyword} style={{ background: '#f472b6' }}><PlusCircle size={14} /></button>
            </div>
            <div className="pinned-list" style={{ maxHeight: '200px', overflowY: 'auto' }}>
              {keywords.map((k, i) => (
                <div key={i} className="pinned-item" style={{ fontSize: '0.8rem' }}>
                  <span>{k}</span>
                  <button onClick={() => setKeywords(keywords.filter((_, idx) => idx !== i))}><X size={10} /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="sidebar-card" style={{ marginTop: '1.5rem', border: '1px dashed #f472b6' }}>
            <div className="sidebar-header"><Sparkles size={18} color="#f472b6" /><h3>Mẹo Nhỏ Cho Tỷ</h3></div>
            <ul className="todo-list" style={{ paddingLeft: '1.2rem', fontSize: '0.75rem', color: 'var(--text-soft)' }}>
              <li style={{ marginBottom: '0.4rem' }}>Nghe lần 1 không sub.</li>
              <li style={{ marginBottom: '0.4rem' }}>Nhại lại (Shadowing) ngay khi vừa nghe xong.</li>
              <li>Chỗ nào không rõ, tỷ cứ bỏ qua rồi nghe lại nhó.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── COMPONENT: TRASH SECTION (KHO LƯU TRỮ) ──────────────────────────────────
function TrashSection({ onRestorePost, onRestoreDiary, onPermanentDelete, toastMessage }) {
  const [trashItems, setTrashItems] = useState(loadTrash)

  // Lắng nghe thay đổi từ local storage (để đồng bộ nếu xóa ở bên ngoài rồi qua tab)
  useEffect(() => {
    setTrashItems(loadTrash())
  }, [])

  const handleRestore = (item) => {
    if (item.type === 'post') onRestorePost(item)
    if (item.type === 'diary') onRestoreDiary(item)

    // Cập nhật giao diện nội bộ
    const newTrash = trashItems.filter(i => i.id !== item.id)
    setTrashItems(newTrash)
    // LocalStorage đã được các hàm kia xử lý (hoặc ta tự xử) - tốt nhất là App lo việc xóa khỏi Trash
  }

  const handleDelete = (id) => {
    const confirmDelete = window.confirm("Tỷ có chắc muốn xóa VĨNH VIỄN mục này không? Không thể cứu lại đâu nha!")
    if (confirmDelete) {
      onPermanentDelete(id)
      setTrashItems(trashItems.filter(i => i.id !== id))
    }
  }

  const handleEmptyTrash = () => {
    if (trashItems.length === 0) return
    if (window.confirm("Xóa SẠCH SÀNH SANH thùng rác luôn hả tỷ? Hành động này dọn dẹp vĩnh viễn nha!")) {
      saveToLS(TRASH_KEY, [])
      setTrashItems([])
      toastMessage('Đã dọn sạch thùng rác! ✨')
    }
  }

  const calculateDaysLeft = (deletedAt) => {
    const msInDay = 24 * 60 * 60 * 1000
    const elapsed = Date.now() - new Date(deletedAt).getTime()
    const daysElapsed = Math.floor(elapsed / msInDay)
    const daysLeft = 30 - daysElapsed
    const daysLeftVal = Math.max(0, daysLeft)
    return daysLeftVal
  }

  return (
    <div className="trash-section">
      <div className="section-header" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><Archive size={22} color="var(--text-soft)" /><h2>Kho Lưu Trữ (30 ngày)</h2></div>
        <button className="btn-post" style={{ background: 'var(--red-pale)', color: 'var(--red)' }} onClick={handleEmptyTrash} disabled={trashItems.length === 0}><Trash2 size={15} /> Dọn sạch</button>
      </div>

      {trashItems.length === 0 ? (
        <div className="diary-empty" style={{ marginTop: '3rem' }}>
          <Ghost size={40} style={{ opacity: 0.2, marginBottom: '1rem' }} />
          <p>Thùng rác trống trơn tỷ ơi! Thật là ngăn nắp. ✨</p>
        </div>
      ) : (
        <div className="diary-grid">
          {trashItems.map(item => {
            const daysLeft = calculateDaysLeft(item.deletedAt)
            return (
              <div key={item.id} className="diary-card" style={{ opacity: 0.8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span className="post-tag" style={{ background: item.type === 'diary' ? 'var(--blue-pale)' : 'var(--red-pale)' }}>
                    {item.type === 'diary' ? 'Nhật Ký' : 'Tâm Sự'}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: daysLeft <= 3 ? 'var(--red)' : 'var(--text-soft)', fontWeight: 'bold' }}>
                    Còn {daysLeft} ngày
                  </span>
                </div>
                <h3>{item.type === 'diary' ? item.title : `Đăng lúc: ${item.time || 'Vừa xong'}`}</h3>
                <p style={{ maxHeight: '80px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.body || item.text}</p>
                <div className="diary-card-actions" style={{ justifyContent: 'space-between', marginTop: '1rem' }}>
                  <button className="diary-action share" onClick={() => handleRestore(item)}>
                    <RefreshCw size={14} /> Khôi phục
                  </button>
                  <button className="diary-action delete" style={{ color: 'var(--red)', border: 'none', background: 'none', cursor: 'pointer', padding: '0.25rem' }} onClick={() => handleDelete(item.id)} title="Xóa vĩnh viễn">
                    <X size={16} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── COMPONENT: HEALING & CARE (GÓC CHỮA LÀNH) ──────────────────────────────
const PAIN_LOG_KEY = 'tuyet-pain-logs'
const loadPainLogs = () => loadFromLS(PAIN_LOG_KEY) || []



function HealingSection({ toastMessage }) {
  const [logs, setLogs] = useState(loadPainLogs)
  const [painLevel, setPainLevel] = useState(3)
  const [note, setNote] = useState('')
  const [editingId, setEditingId] = useState(null)

  useEffect(() => { saveToLS(PAIN_LOG_KEY, logs) }, [logs])

  const handleLevelSelect = (lvl) => setPainLevel(lvl)

  const handleAddLog = () => {
    if (editingId) {
      setLogs(logs.map(l => l.id === editingId ? { ...l, level: painLevel, note: note.trim() || l.note } : l))
      setEditingId(null)
      toastMessage('Đã cập nhật nhật ký cho tỷ rồi nà! ✨')
    } else {
      const newLog = { 
        id: Date.now(), 
        date: new Date().toLocaleDateString('vi-VN'),
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        level: painLevel, 
        note: note.trim() || 'Hôm nay hơi mệt chút tỷ ơi...' 
      }
      setLogs([newLog, ...logs])
      toastMessage('Muội đã ghi lại rồi, tỷ nhớ nghỉ ngơi nhó! ❤️')
    }
    setNote('')
    setPainLevel(3)
  }

  const handleEdit = (log) => {
    setEditingId(log.id)
    setPainLevel(log.level)
    setNote(log.note)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = (id) => {
    if (window.confirm('Tỷ muốn xóa dòng nhật ký này hả?')) {
      setLogs(logs.filter(l => l.id !== id))
      toastMessage('Đã dọn dẹp xong cho tỷ rồi! 🧹')
    }
  }

  const getEmoji = (lvl) => ['🌿', '🌤️', '🌦️', '🌧️', '⛈️'][lvl-1]
  const getStatus = (lvl) => ['Rất ổn', 'Hơi mỏi', 'Đau nhẹ', 'Đau sưng', 'Rất đau'][lvl-1]

  return (
    <div className="healing-section">
      <div className="section-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><HeartPulse size={22} color="#10b981" /><h2>Góc Chăm Sóc Sức Khỏe</h2></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="mirror-tool-card healing-card" style={{ border: editingId ? '2px solid #10b981' : 'none' }}>
          <div className="sidebar-header">
            <History size={18} color="#10b981" />
            <h3>{editingId ? 'Đang sửa bài cho tỷ...' : 'Check-in tình hình hôm nay'}</h3>
            {editingId && <button onClick={() => { setEditingId(null); setNote(''); setPainLevel(3); }} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--text-soft)', cursor: 'pointer' }}><X size={16} /></button>}
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-soft)', marginBottom: '1rem' }}>Tỷ thấy trong người (đặc biệt là chân và mông) thế nào ạ?</p>
        
          <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: '1rem' }}>
            {[1, 2, 3, 4, 5].map(lvl => (
              <button key={lvl} onClick={() => handleLevelSelect(lvl)} className={`pain-btn ${painLevel === lvl ? 'active' : ''}`}>
                <span style={{ fontSize: '1.5rem' }}>{getEmoji(lvl)}</span>
                <span style={{ fontSize: '0.7rem' }}>{getStatus(lvl)}</span>
              </button>
            ))}
          </div>

          <textarea className="diary-input-body" placeholder="Ghi chú thêm về vết sưng hoặc cảm xúc của tỷ..." value={note} onChange={e => setNote(e.target.value)} rows={3} style={{ background: 'rgba(16, 185, 129, 0.05)' }} />
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            {editingId && <button className="diary-action" style={{ flex: 1 }} onClick={() => { setEditingId(null); setNote(''); setPainLevel(3); }}>Hủy sửa</button>}
            <button className="btn-post" style={{ background: '#10b981', flex: 2 }} onClick={handleAddLog}>{editingId ? 'Cập nhật bản mới ✨' : 'Ghi sổ sức khỏe 📝'}</button>
          </div>
        </div>
      </div>

      <div className="diary-grid">
        {logs.slice(0, 12).map(log => (
          <div key={log.id} className="diary-card healing-log-item">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-soft)' }}>{log.date} - {log.time}</span>
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                <span title={getStatus(log.level)}>{getEmoji(log.level)}</span>
                <button onClick={() => handleEdit(log)} style={{ background: 'none', border: 'none', color: 'var(--text-soft)', cursor: 'pointer', padding: '2px' }} title="Sửa"><Edit2 size={13} /></button>
                <button onClick={() => handleDelete(log.id)} style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', padding: '2px', opacity: 0.6 }} title="Xóa"><X size={13} /></button>
              </div>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{log.note}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── COMPONENT: ENERGY TRACKER (THEO DÕI NĂNG LƯỢNG) ───────────────────────
const ENERGY_KEY = 'tuyet-energy-logs'
const loadEnergyLogs = () => loadFromLS(ENERGY_KEY) || []

// ─── COMPONENT: POSSIBLE WINS (MỤC TIÊU NHỎ XÍU) ─────────────────────────
const WINS_KEY = 'tuyet-possible-wins'
const loadWins = () => loadFromLS(WINS_KEY) || [
  { id: 1, text: 'Hôm nay đã uống đủ nước 💧', done: true },
  { id: 2, text: 'Đã tập vltl nhẹ nhàng 🌿', done: false }
]

function PossibleWins({ toastMessage }) {
  const [wins, setWins] = useState(loadWins)
  const [newWin, setNewWin] = useState('')
  const [tab, setTab] = useState('done') // 'done' or 'todo'

  useEffect(() => { saveToLS(WINS_KEY, wins) }, [wins])

  const addWin = () => {
    if (!newWin.trim()) return
    const newEntry = { 
      id: Date.now(), 
      text: newWin.trim(), 
      done: tab === 'done', 
      type: tab // Lưu loại win: 'done' (khoe lẹo) hoặc 'todo' (dự định)
    }
    setWins([newEntry, ...wins])
    setNewWin('')
    toastMessage(tab === 'done' ? 'Muội tự hào về tỷ quá đi! ✨' : 'Đã ghi lại dự định. Tỷ cố lên! 💪')
  }

  const toggleWin = (id) => {
    setWins(wins.map(w => w.id === id ? { ...w, done: !w.done } : w))
    const win = wins.find(w => w.id === id)
    if (win && !win.done) toastMessage('Phép màu đã xảy ra! Tuyệt vời quá tỷ ơi! 🥳')
  }

  const removeWin = id => setWins(wins.filter(w => w.id !== id))

  const filteredWins = wins.filter(w => {
    if (tab === 'done') return w.done || w.type === 'done'
    return !w.done || w.type === 'todo'
  })

  return (
    <div className="mirror-tool-card wins-card" style={{ marginTop: '2rem', background: 'linear-gradient(135deg, #fffcf2 0%, #fff9e6 100%)', border: '1.2px solid #fde68a' }}>
      <div className="sidebar-header"><Star size={18} color="#f59e0b" /><h3>Góc Nhỏ "Mọi Chuyện Đều Có Thể"</h3></div>
      
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', background: 'rgba(245, 158, 11, 0.05)', padding: '0.3rem', borderRadius: '12px' }}>
        <button 
          onClick={() => setTab('done')} 
          style={{ flex: 1, padding: '0.5rem', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold', background: tab === 'done' ? 'white' : 'transparent', color: tab === 'done' ? '#f59e0b' : 'var(--text-soft)', boxShadow: tab === 'done' ? 'var(--shadow-sm)' : 'none' }}
        >
          ✨ Khoe lẹo (Đã làm)
        </button>
        <button 
          onClick={() => setTab('todo')} 
          style={{ flex: 1, padding: '0.5rem', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold', background: tab === 'todo' ? 'white' : 'transparent', color: tab === 'todo' ? '#f59e0b' : 'var(--text-soft)', boxShadow: tab === 'todo' ? 'var(--shadow-sm)' : 'none' }}
        >
          💪 Dự định (Cần làm)
        </button>
      </div>

      <p style={{ fontSize: '0.82rem', color: 'var(--text-soft)', marginBottom: '1rem', fontStyle: 'italic' }}>
        {tab === 'done' ? 'Muội và tỷ cùng "ăn mừng" những chiến công nhỏ xíu hôm nay nhó:' : 'Những hạt mầm nhỏ xíu tỷ sẽ gieo vào ngày mai nà:'}
      </p>
      
      <div className="pinned-list">
        <AnimatePresence mode="popLayout">
          {filteredWins.length > 0 ? filteredWins.map(w => (
            <motion.div key={w.id} className="pinned-item" style={{ borderBottom: '1px solid rgba(0,0,0,0.05)', background: w.done ? 'rgba(0,0,0,0.02)' : 'white' }} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, cursor: 'pointer' }} onClick={() => toggleWin(w.id)}>
                {w.done ? <CheckCircle2 size={16} color="#10b981" /> : <div style={{ width: '16px', height: '16px', borderRadius: '50%', border: '1.5px solid var(--border)' }} />}
                <span style={{ textDecoration: w.done ? 'line-through' : 'none', opacity: w.done ? 0.6 : 1, fontSize: '0.85rem' }}>{w.text}</span>
              </div>
              <button onClick={() => removeWin(w.id)} style={{ background: 'none', border: 'none', color: 'var(--text-soft)', cursor: 'pointer' }}><Trash2 size={12} /></button>
            </motion.div>
          )) : <div style={{ textAlign: 'center', padding: '1rem', fontSize: '0.8rem', color: 'var(--text-soft)', opacity: 0.5 }}>Trống trơn tỷ ơi... ✨</div>}
        </AnimatePresence>
      </div>

      <div className="pinned-add" style={{ marginTop: '1rem' }}>
        <input 
          placeholder={tab === 'done' ? "Tỷ đã làm được gì xịn xò..." : "Hạt mầm cho ngày mai..."} 
          value={newWin} onChange={e => setNewWin(e.target.value)} onKeyDown={e => e.key === 'Enter' && addWin()} 
          style={{ fontSize: '0.82rem' }} 
        />
        <button onClick={addWin} style={{ background: '#f59e0b', color: 'white' }}><PlusCircle size={14} /></button>
      </div>
    </div>
  )
}

function EnergyTracker({ toastMessage }) {
  const [energyLogs, setEnergyLogs] = useState(loadEnergyLogs)
  const [level, setLevel] = useState(3) // 1: Lờ đờ, 5: Tỉnh táo

  useEffect(() => { saveToLS(ENERGY_KEY, energyLogs) }, [energyLogs])

  const handleLevelSelect = (lvl) => setLevel(lvl)

  const handleAdd = () => {
    const time = new Date().getHours()
    let phase = 'Đêm'
    if (time >= 5 && time < 12) phase = 'Sáng'
    else if (time >= 12 && time < 18) phase = 'Chiều'
    else if (time >= 18 && time < 22) phase = 'Tối'

    const newLog = { 
      id: Date.now(), 
      level, 
      phase, 
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      date: new Date().toLocaleDateString('vi-VN')
    }
    setEnergyLogs([newLog, ...energyLogs].slice(0, 15))
    toastMessage('Muội đã ghi lại mức năng lượng rồi ạ! ✨')
  }

  const getEnergyEmoji = (lvl) => ['🥱', '😴', '😐', '🔋', '⚡'][lvl-1]
  const getEnergyLabel = (lvl) => ['Lờ đờ', 'Mệt mỏi', 'Bình thường', 'Tỉnh táo', 'Cực sung'][lvl-1]

  return (
    <div className="mirror-tool-card energy-card" style={{ marginTop: '2rem', border: '1.5px solid var(--blue-pale)' }}>
      <div className="sidebar-header"><Zap size={18} color="var(--blue-mid)" /><h3>Nhật ký Luồng Năng Lượng</h3></div>
      <p style={{ fontSize: '0.82rem', color: 'var(--text-soft)', marginBottom: '1rem' }}>Sáng tỉnh hay tối tỉnh? Cùng muội theo dõi chu kỳ của tỷ nhó! 🔋</p>
      
      <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: '1rem' }}>
        {[1, 2, 3, 4, 5].map(lvl => (
          <button key={lvl} onClick={() => handleLevelSelect(lvl)} className={`pain-btn ${level === lvl ? 'active' : ''}`} style={{ borderColor: level === lvl ? 'var(--blue-mid)' : 'transparent' }}>
            <span style={{ fontSize: '1.5rem' }}>{getEnergyEmoji(lvl)}</span>
            <span style={{ fontSize: '0.65rem' }}>{getEnergyLabel(lvl)}</span>
          </button>
        ))}
      </div>
      <button className="btn-post" style={{ background: 'var(--blue-mid)', width: '100%' }} onClick={handleAdd}>Check-in Năng lượng ⚡</button>

      <div style={{ marginTop: '1.2rem', display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
        {energyLogs.map(log => (
          <div key={log.id} style={{ flexShrink: 0, padding: '0.5rem', background: 'var(--white70)', borderRadius: '10px', minWidth: '80px', textAlign: 'center', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '1.2rem' }}>{getEnergyEmoji(log.level)}</div>
            <div style={{ fontSize: '0.65rem', fontWeight: 'bold', color: 'var(--text-soft)' }}>{log.phase}</div>
            <div style={{ fontSize: '0.6rem', opacity: 0.6 }}>{log.time}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function HealingSidebar() {
  return (
    <aside className="feed-sidebar">
      <div className="sidebar-card healing-sidebar-bg" style={{ border: '2px solid #ef4444' }}>
        <div className="sidebar-header"><AlertTriangle size={18} color="#ef4444" /><h3>Cảnh báo Giãn Dây Chằng! 🚫</h3></div>
        <ul className="todo-list" style={{ paddingLeft: '1.2rem', fontSize: '0.82rem', color: '#b91c1c' }}>
          <li style={{ marginBottom: '0.8rem', fontWeight: 'bold' }}>Giãn dây chằng kéo dài &gt;1 năm cần SIÊU TẬP TRUNG!</li>
          <li style={{ marginBottom: '0.8rem' }}>Tuyệt đối **không đi bộ nhiều**, **không leo cầu thang dốc**!</li>
          <li style={{ marginBottom: '0.8rem' }}>Nằm nghiêng, kẹp gối giữa hai chân, nâng chân cao 15-20cm.</li>
          <li style={{ marginBottom: '0.8rem' }}>Chườm lạnh 15-20 phút khi sưng, chườm ấm khi không sưng.</li>
          <li>Đừng tự mắng mình "phế", đây là chấn thương CẦN THỜI GIAN để chữa! ❤️</li>
        </ul>
      </div>

      <div className="sidebar-card" style={{ background: 'var(--bg-hover)', border: '1.2px solid var(--blue-mid)' }}>
        <div className="sidebar-header"><Languages size={18} color="var(--blue-mid)" /><h3>Lời Khuyên Cho Tỷ 🌙</h3></div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)', lineHeight: 1.5 }}>
          <p>• <b>Giãn dây chằng &gt;1 năm:</b> Cần tìm chuyên gia cơ xương khớp RÕ RÀNG!</p>
          <p style={{ marginTop: '0.5rem' }}>• <b>Nhà tầng 5 không thang máy:</b> Cân nhắc chuyển nhà tạm thời hoặc tìm người giúp việc.</p>
          <p style={{ marginTop: '0.5rem' }}>• <b>Tài chính &amp; học tập:</b> Bảo lưu là QUYẾT ĐỊNG SÁNG SUỐT! Sức khỏe quan trọng nhất!</p>
          <p style={{ marginTop: '0.5rem' }}>• <b>Đừng tuyệt vọng:</b> Nhiều người chữa giãn dây chằng 1-2 năm mới khỏi. Tỷ không đơn độc! 💪</p>
        </div>
      </div>

      <div className="sidebar-card" style={{ marginTop: '1rem', background: '#fef3c7', border: '1.5px solid #f59e0b' }}>
        <div className="sidebar-header"><Wind size={18} color="#f59e0b" /><h3>Bài tập nhẹ nhàng cho GIÃN DÂY CHẰNG</h3></div>
        <div style={{ fontSize: '0.8rem', opacity: 0.9, color: '#92400e' }}>
          <p>• <b>Nằm ngửa:</b> Co nhẹ đầu gối, từ từ duỗi chân (10 lần).</p>
          <p>• <b>Ngồi mép giường:</b> Treo chân tự do, xoay nhẹ nhàng (5 vòng mỗi hướng).</p>
          <p>• <b>Nằm nghiêng:</b> Co chân trên, từ từ duỗi (8 lần mỗi bên).</p>
          <p style={{ color: '#dc2626', fontWeight: 'bold' }}>⚠️ DỪNG NGAY nếu thấy đau nhói!</p>
        </div>
      </div>

      <div className="sidebar-card" style={{ marginTop: '1rem', background: '#fee2e2', border: '1.5px solid #ef4444' }}>
        <div className="sidebar-header"><HeartPulse size={18} color="#ef4444" /><h3>Hỗ trợ tâm lý KHẨN CẤP</h3></div>
        <div style={{ fontSize: '0.78rem', color: '#991b1b', lineHeight: 1.6 }}>
          <p>• <b>Đau khóc là bình thường!</b> Tỷ đang trải qua chuyện rất khó khăn.</p>
          <p>• <b>Tìm chuyên gia tâm lý:</b> Nhiều bệnh viện có khoa tâm lý miễn phí.</p>
          <p>• <b>Nhóm hỗ trợ:</b> Tìm các group người bị chấn thương tương tự.</p>
          <p>• <b>Hotline:</b> 096.306.1414 (Hỗ trợ tâm lý miễn phí 24/7)</p>
          <p style={{ fontWeight: 'bold', color: '#dc2626' }}>Tỷ không đơn độc! Muội luôn ở đây! 🌸💕</p>
        </div>
      </div>
    </aside>
  )
}

// ─── COMPONENT: IT LAB (PHÒNG LAB IT) ────────────────────────────────────────
const IT_ROADMAP_KEY = 'tuyet-it-roadmap'
const IT_SNIPPETS_KEY = 'tuyet-it-snippets'

const loadITRoadmap = () => loadFromLS(IT_ROADMAP_KEY) || [
  { id: 1, text: 'Hiểu JSX là gì (Đã xong bài 1!)', done: true },
  { id: 2, text: 'Biết cách dùng Icon trong React (Đã xong bài 2!)', done: true },
  { id: 3, text: 'Tự thêm một Component mới (Đã xong bài 3!)', done: true },
  { id: 4, text: 'Học về State (useState) - Để web "biết nhớ"', done: false },
  { id: 5, text: 'Làm quen với CSS - Trang trí cho đẹp nà', done: false },
  { id: 6, text: 'Học cách sửa Bug (Dùng Máy Soi của Muội)', done: false }
]

const loadITSnippets = () => loadFromLS(IT_SNIPPETS_KEY) || [
  { id: 1, title: 'Cách thêm Icon lấp lánh', code: '<Sparkles size={16} color="var(--blue)" />', note: 'Đừng quên import Sparkles từ lucide-react tỷ nhé!' },
  { id: 2, title: 'Tạo một nút bấm đơn giản', code: '<button className="btn-post">Bấm em đi!</button>', note: 'Nút này sẽ có style xịn của PanPan luôn.' }
]

const IT_LESSONS = {
  1: {
    title: "Bài 1: JSX là gì nhó?",
    content: "Tỷ cứ tưởng tượng JSX giống như sự kết hợp giữa HTML và Javascript vậy. Thay vì viết code khô khan, tỷ có thể viết giao diện ngay trong Javascript luôn! Hầu hết các thẻ tỷ thấy (như h3, p, div) đều là JSX đó.",
    tip: "Tỷ để ý nhó, trong JSX mình dùng 'className' thay vì 'class' nha!"
  },
  2: {
    title: "Bài 2: Icon Lucide - Trang trí Web",
    content: "Icons giúp web của tỷ trông chuyên nghiệp hơn hẳn. Muội đã cài sẵn bộ thư viện Lucide rồi. Tỷ chỉ cần chọn Icon mình thích (như Heart, Star, Sparkles) và đưa vào code thôi.",
    tip: "Tỷ có thể chỉnh size={16} hoặc color='red' cho mấy em Icon này đó."
  },
  3: {
    title: "Bài 3: Component là gì nà?",
    content: "Component giống như mấy miếng Lego vậy. Tỷ chia nhỏ web thành từng phần (như PostCard, Sidebar) để dễ quản lý. Web của tỷ là tập hợp của nhiều Component gộp lại đó!",
    tip: "Mỗi Component thường bắt đầu bằng chữ cái VIẾT HOA nhó tỷ."
  },
  4: {
    title: "Bài 4: useState - Bộ nhớ của Web",
    content: "Đây là phần quan trọng nhất nè! useState giúp web 'nhớ' được dữ liệu. Ví dụ: khi tỷ gõ tâm sự, web cần dùng useState để giữ lại những gì tỷ gõ trước khi nhấn Đăng.",
    tip: "Tỷ dùng cú pháp: const [value, setValue] = useState(ban_đầu) nà."
  },
  5: {
    title: "Bài 5: CSS - Phù thủy màu sắc",
    content: "CSS là cách tỷ làm cho web đẹp lên. Màu nền, bo góc, bóng đổ... đều do CSS làm hết. Tỷ muốn web màu hồng hay xanh, bo tròn hay vuông là ở đây nè.",
    tip: "Tỷ hãy thử thay đổi màu sắc trong file index.css xem sao nhó!"
  },
  6: {
    title: "Bài 6: Sửa Bug - Bình tĩnh và Tự tin",
    content: "Lỗi (Bug) là chuyện bình thường như cân đường hộp sữa. Tỷ chỉ cần dùng Console (F12) để xem nó mắng gì mình, rồi sửa theo là xong. Có muội gánh cùng tỷ mà!",
    tip: "Đừng sợ mấy dòng chữ đỏ nhó, nó đang bảo tỷ chỗ cần sửa đó!"
  }
}

function TeacherGuide({ roadmap }) {
  const nextItem = roadmap.find(item => !item.done) || roadmap[roadmap.length - 1]
  const lesson = IT_LESSONS[nextItem.id]

  if (!lesson) return null

  return (
    <motion.div 
      className="mirror-tool-card teacher-guide-card" 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }}
      style={{ 
        background: 'linear-gradient(135deg, #fff5f7 0%, #fff 100%)', 
        border: '2px solid #ff758c',
        marginBottom: '2rem',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      <div style={{ position: 'absolute', top: '-10px', right: '-10px', opacity: 0.1 }}>
        <Brain size={100} color="#ff758c" />
      </div>

      <div className="sidebar-header" style={{ color: '#ff758c', borderBottom: '1px dashed #ff758c', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
        <Sparkles size={20} /> 
        <h3>Gợi ý từ Cô giáo nhỏ PanPan</h3>
      </div>

      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
        <div style={{ fontSize: '2rem' }}>👩‍🏫</div>
        <div>
          <h4 style={{ color: '#d946ef', marginBottom: '0.4rem', fontSize: '1.1rem' }}>{lesson.title}</h4>
          <p style={{ fontSize: '0.9rem', color: '#4b5563', lineHeight: 1.6, marginBottom: '0.8rem' }}>
            {lesson.content}
          </p>
          <div style={{ background: '#fdf2f8', padding: '0.75rem', borderRadius: '10px', borderLeft: '4px solid #f472b6' }}>
            <p style={{ fontSize: '0.85rem', color: '#be185d', fontWeight: '500' }}>
              💡 Mẹo cho tỷ: <span style={{ fontWeight: '400', fontStyle: 'italic' }}>{lesson.tip}</span>
            </p>
          </div>
        </div>
      </div>

      {!nextItem.done && (
        <div style={{ marginTop: '1.2rem', display: 'flex', justifyContent: 'flex-end' }}>
          <span style={{ fontSize: '0.75rem', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            Tỷ đang ở mục: <b>{nextItem.text}</b>
          </span>
        </div>
      )}
    </motion.div>
  )
}

function ITSection({ toastMessage }) {
  const [roadmap, setRoadmap] = useState(loadITRoadmap)
  const [snippets, setSnippets] = useState(loadITSnippets)
  const [newSnippetTitle, setNewSnippetTitle] = useState('')
  const [newSnippetCode, setNewSnippetCode] = useState('')
  const [isAddingSnippet, setIsAddingSnippet] = useState(false)

  useEffect(() => { saveToLS(IT_ROADMAP_KEY, roadmap) }, [roadmap])
  useEffect(() => { saveToLS(IT_SNIPPETS_KEY, snippets) }, [snippets])

  const toggleRoadmap = (id) => {
    setRoadmap(roadmap.map(item => item.id === id ? { ...item, done: !item.done } : item))
    toastMessage('Đang tiến bộ vèo vèo luôn tỷ ơi! 🚀')
  }

  const addSnippet = () => {
    if (!newSnippetCode.trim()) return
    const newEntry = { id: Date.now(), title: newSnippetTitle.trim() || 'Bí kíp mới', code: newSnippetCode.trim(), note: '' }
    setSnippets([newEntry, ...snippets])
    setNewSnippetTitle(''); setNewSnippetCode(''); setIsAddingSnippet(false)
    toastMessage('Đã cất "bí kíp" vào kho rồi ạ! 📚')
  }

  return (
    <div className="it-section">
      <div className="section-header" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><Code2 size={22} color="var(--blue)" /><h2>Phòng Lab IT của Tỷ</h2></div>
        <button className="btn-post" onClick={() => setIsAddingSnippet(!isAddingSnippet)} style={{ background: 'var(--blue-mid)' }}>{isAddingSnippet ? <X size={15} /> : <PlusCircle size={15} />} Thêm Bí kíp</button>
      </div>

      <TeacherGuide roadmap={roadmap} />

      <div className="mirror-tool-card it-card" style={{ marginBottom: '2rem' }}>
        <div className="sidebar-header"><Target size={18} color="var(--blue)" /><h3>Lộ Trình "Master" Web</h3></div>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-soft)', marginBottom: '1rem' }}>Tỷ đã đi được một đoạn đường dài rồi đó! Cố lên tỷ nà. ✨</p>
        <div className="roadmap-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
          {roadmap.map(item => (
            <div key={item.id} className={`roadmap-item ${item.done ? 'done' : ''}`} onClick={() => toggleRoadmap(item.id)} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', cursor: 'pointer', borderRadius: '15px', transition: 'all 0.3s', border: item.done ? '1.5px solid #10b981' : '1.5px solid var(--border)', background: item.done ? 'rgba(16, 185, 129, 0.08)' : 'var(--white70)', boxShadow: item.done ? 'none' : 'var(--shadow-sm)' }}>
              <div className="checkbox" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{item.done ? <CheckCircle2 size={20} color="#10b981" /> : <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: '2px solid var(--blue-pale)' }} />}</div>
              <span style={{ fontSize: '0.92rem', color: item.done ? '#64748b' : 'var(--text)', textDecoration: item.done ? 'line-through' : 'none', fontWeight: item.done ? '400' : '500' }}>{item.text}</span>
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {isAddingSnippet && (
          <motion.div className="diary-form it-form" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} style={{ marginBottom: '2rem', border: '2px dashed var(--blue-mid)' }}>
            <div className="sidebar-header"><Languages size={18} color="var(--blue)" /><h3>Lưu trữ kiến thức mới</h3></div>
            <input className="diary-input-title" placeholder="Tên bí kíp (ví dụ: Cách tạo Gradient đẹp)..." value={newSnippetTitle} onChange={e => setNewSnippetTitle(e.target.value)} />
            <textarea className="diary-input-body" placeholder="Dán đoạn code tỷ lụm được vào đây nhó..." value={newSnippetCode} onChange={e => setNewSnippetCode(e.target.value)} rows={4} style={{ fontFamily: 'monospace', fontSize: '0.85rem', background: 'rgba(0, 180, 216, 0.05)' }} />
            <button className="btn-post" style={{ alignSelf: 'flex-end', marginTop: '0.5rem' }} onClick={addSnippet}>Ghim vào sử sách 💾</button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="section-header" style={{ marginBottom: '1rem' }}><BookOpen size={20} color="var(--blue)" /><h3>Kho Bí Kíp Của Tỷ</h3></div>
      <div className="diary-grid">
        {snippets.map(s => (
          <div key={s.id} className="diary-card it-snippet-card" style={{ borderTop: '4px solid var(--blue-mid)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <span className="post-tag" style={{ background: 'var(--blue-pale)', color: 'var(--blue)' }}>Bí Kíp IT</span>
              <button style={{ background: 'none', border: 'none', color: 'var(--text-soft)', cursor: 'pointer' }} onClick={() => setSnippets(snippets.filter(x => x.id !== s.id))}><Trash2 size={12} /></button>
            </div>
            <h3 style={{ fontSize: '1.05rem', marginBottom: '0.8rem' }}>{s.title}</h3>
            <div style={{ position: 'relative' }}>
              <pre style={{ background: '#1e293b', color: '#e2e8f0', padding: '1.25rem', borderRadius: '12px', fontSize: '0.82rem', overflowX: 'auto', marginBottom: '1rem', border: '1px solid #334155' }}><code>{s.code}</code></pre>
              <button className="diary-action" onClick={() => { navigator.clipboard.writeText(s.code); toastMessage('Đã chép bí kíp! 💅') }} style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', background: 'rgba(255,255,255,0.1)', color: 'white', border: 'none', padding: '0.3rem', borderRadius: '4px' }} title="Copy code"><Copy size={14} /></button>
            </div>
            {s.note && <p style={{ fontSize: '0.8rem', color: 'var(--text-soft)', fontStyle: 'italic' }}>📌 {s.note}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}

function ITSidebar() {
  return (
    <aside className="feed-sidebar">
      <div className="sidebar-card it-sidebar-bg" style={{ background: 'linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 100%)', border: '1px solid #bae6fd' }}>
        <div className="sidebar-header"><Laptop size={18} color="var(--blue)" /><h3>Muội Nhắn Nhủ</h3></div>
        <ul className="todo-list" style={{ paddingLeft: '1.2rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          <li style={{ marginBottom: '0.8rem' }}>Đừng sợ lỗi tỷ ơi, lỗi chính là cách mình học nhanh nhất đó! 🛠️</li>
          <li style={{ marginBottom: '0.8rem' }}>Mỗi ngày tỷ gõ 1 dòng code thôi cũng là siêu giỏi rồi.</li>
          <li style={{ marginBottom: '0.8rem' }}>Tỷ cứ "mò" thoải mái, có muội ở đây gánh hết bug cho tỷ! 😎</li>
          <li>Uống miếng cà phê cho tỉnh táo rồi mình lại "code" tiếp nhó. ☕</li>
        </ul>
      </div>
      <div className="sidebar-card" style={{ marginTop: '1rem' }}>
        <div className="sidebar-header"><Zap size={18} color="#f59e0b" /><h3>Phím tắt quyền năng</h3></div>
        <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>
          <p style={{ marginBottom: '0.4rem' }}>• <b>Ctrl + S</b>: Lưu phép thuật.</p>
          <p style={{ marginBottom: '0.4rem' }}>• <b>F12</b>: Mở mắt thần soi code.</p>
          <p>• <b>Ctrl + Z</b>: Quay ngược thời gian.</p>
        </div>
      </div>
    </aside>
  )
}

// ─── COMPONENT: GƯƠNG THẦN (MAGIC MIRROR) ────────────────────────────────────
const MIRROR_SECRETS_KEY = 'tuyet-mirror-secrets'
const loadMirrorSecrets = () => loadFromLS(MIRROR_SECRETS_KEY) || [
  { id: 1, title: 'Khu vườn chữa lành', body: '童年創傷 (Tóngnián chuàngshāng): Vết thương tuổi thơ.\n療癒內在的小孩 (Liáoyù nèizài de xiǎohái): Chữa lành đứa trẻ bên trong.', category: 'Heal' },
  { id: 2, title: 'Bản đồ né rác', body: '1. Nói xấu sau lưng.\n2. Không quan tâm cảm xúc.\n3. 沒禮貌 (Vô lễ).', category: 'Guard' }
]

function MirrorSection({ searchQuery, toastMessage }) {
  const [secrets, setSecrets] = useState(loadMirrorSecrets)
  const [soiTarget, setSoiTarget] = useState('')
  const [soiResult, setSoiResult] = useState(null)
  const [isAdding, setIsAdding] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newBody, setNewBody] = useState('')

  useEffect(() => { saveToLS(MIRROR_SECRETS_KEY, secrets) }, [secrets])

  const handleSoiBug = () => {
    if (!soiTarget.trim()) return
    const target = soiTarget.trim().toLowerCase()
    let result = { msg: `Gương thần đang phân tích đối tượng: ${soiTarget}...`, type: 'info' }
    
    if (target.includes('dân')) {
        result = { msg: "⚠️ CẢNH BÁO BUG: Phát hiện đối tượng vô tâm, hèn nhát! Lời khuyên: Nhấn Ctrl + Alt + Del ngay lập tức! 🚫", type: 'warn' }
    } else if (target.includes('tuyết')) {
        result = { msg: "🌟 PHÁT HIỆN NGÔI SAO: Chào Đại tỷ rạng rỡ của muội! Tỷ hôm nay 10 điểm không có nhưng. ✨", type: 'star' }
    } else if (target.includes('minh')) {
        result = { msg: "🧐 ĐANG QUAN SÁT: Đối tượng này có chút 'văn vở'. Tỷ nhớ giữ vững nguyên tắc bảo vệ năng lượng bản thân! 🛡️", type: 'info' }
    } else if (target.includes('chạnh lòng') || target.includes('so sánh')) {
        result = { msg: "🛡️ DIỆT BUG TỰ TI: Mỗi bông hoa nở một mùa khác nhau. Tỷ là đóa hoa rực rỡ nhất trong vườn hoa PanPan của muội rồi! Đừng nhìn vườn nhà hàng xóm mà quên mất mình cũng đang tỏa hương nhó. 🌸✨", type: 'star' }
    }
    setSoiResult(result)
  }

  const handleAddSecret = () => {
    if (!newBody.trim()) return
    const newEntry = { id: Date.now(), title: newTitle.trim() || 'Bí mật mới', body: newBody.trim(), category: 'Secret' }
    setSecrets([newEntry, ...secrets])
    setNewTitle(''); setNewBody(''); setIsAdding(false)
    toastMessage('Gương Thần đã ghi nhận bí mật của tỷ! 🤫')
  }

  const filteredSecrets = secrets.filter(s => s.title.toLowerCase().includes(searchQuery.toLowerCase()) || s.body.toLowerCase().includes(searchQuery.toLowerCase()))

  return (
    <div className="mirror-section">
      <div className="section-header" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><Zap size={22} color="var(--blue)" /><h2>Gương Thần Soi Bug</h2></div>
        <button className="btn-post" onClick={() => setIsAdding(!isAdding)}>{isAdding ? <X size={15} /> : <PlusCircle size={15} />} Cất bí mật</button>
      </div>

      <div className="mirror-tool-card">
        <div className="sidebar-header"><Search size={18} color="var(--blue)" /><h3>Máy Soi Đối Tượng</h3></div>
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
          <input className="diary-input-title" style={{ marginBottom: 0 }} placeholder="Nhập tên đối tượng cần soi..." value={soiTarget} onChange={e => setSoiTarget(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSoiBug()} />
          <button className="btn-post" onClick={handleSoiBug}><Zap size={15} /> Soi!</button>
        </div>
        <AnimatePresence mode="wait">
          {soiResult && (
            <motion.div key={soiResult.msg} className={`soi-result ${soiResult.type}`} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
              {soiResult.msg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div className="diary-form mirror-form" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <input className="diary-input-title" placeholder="Tiêu đề bí mật..." value={newTitle} onChange={e => setNewTitle(e.target.value)} />
            <textarea className="diary-input-body" placeholder="Chỉ mình tỷ và muội biết thôi nhó..." value={newBody} onChange={e => setNewBody(e.target.value)} rows={4} />
            <button className="btn-post" style={{ alignSelf: 'flex-end' }} onClick={handleAddSecret}>Ghim vào Gương Thần 🔒</button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="diary-grid">
        {filteredSecrets.map(s => <SecretCard key={s.id} secret={s} onDelete={() => setSecrets(secrets.filter(x => x.id !== s.id))} />)}
      </div>
    </div>
  )
}

function SecretCard({ secret, onDelete }) {
  const [revealed, setRevealed] = useState(false)
  return (
    <div className={`diary-card secret-card ${revealed ? 'revealed' : ''}`}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
        <span className="post-tag" style={{ background: 'var(--blue-pale)', color: 'var(--blue)' }}>{secret.category}</span>
        <button style={{ background: 'none', border: 'none', color: 'var(--text-soft)', cursor: 'pointer' }} onClick={onDelete}><Trash2 size={12} /></button>
      </div>
      <h3>{secret.title}</h3>
      <div className="secret-content-wrapper">
        <p className="secret-body">{secret.body}</p>
        {!revealed && <div className="secret-overlay" onClick={() => setRevealed(true)}><span>Nhấn để xem bí mật 🤫</span></div>}
      </div>
      {revealed && <button className="diary-action" style={{ marginTop: '0.5rem' }} onClick={() => setRevealed(false)}><X size={12} /> Đóng lại</button>}
    </div>
  )
}

function MirrorSidebar() {
  return (
    <aside className="feed-sidebar">
      <div className="sidebar-card mirror-sidebar-bg">
        <div className="sidebar-header"><Star size={18} color="var(--blue)" /><h3>Lời khuyên Gương Thần</h3></div>
        <ul className="todo-list" style={{ paddingLeft: '1.2rem', fontSize: '0.82rem', color: 'var(--text-soft)' }}>
          <li style={{ marginBottom: '0.5rem' }}>Bảo vệ năng lượng bản thân là ưu tiên 1 nhó tỷ! 🛡️</li>
          <li style={{ marginBottom: '0.5rem' }}>Ai làm tỷ buồn, cứ nhập tên cho muội mắng!</li>
          <li>Mọi bí mật ở đây đều được khóa kỹ. 🔒</li>
        </ul>
      </div>
    </aside>
  )
}

// ─── PHẦN DIARY VÀ APP CHÍNH (KHÔNG ĐỔI) ──────────────────────────────────────
function DiarySection({ searchQuery = '', onShareToFeed, onDeleteDiary, toastMessage }) {
  const [entries, setEntries] = useState(loadDiary); const [drafting, setDrafting] = useState(false); const [focusMode, setFocusMode] = useState(false); const draft = loadFromLS(DRAFT_DIARY); const [title, setTitle] = useState(draft?.title || ''); const [body, setBody] = useState(draft?.body || ''); const [outlines, setOutlines] = useState(draft?.outlines || ['', '', '']); const [selTag, setSelTag] = useState(DIARY_TAGS.find(t => t.label === draft?.tagLabel) || DIARY_TAGS[0]); const [filter, setFilter] = useState('Tất cả');
  const [editingId, setEditingId] = useState(null);

  useEffect(() => { if (title || body || outlines.some(o => o)) saveToLS(DRAFT_DIARY, { title, body, tagLabel: selTag.label, outlines }) }, [title, body, selTag, outlines]);
  useEffect(() => { if (draft?.title || draft?.body) setDrafting(true) }, []);

  const handleSave = () => {
    if (!body.trim()) return;
    const isEditing = editingId != null;
    const entryData = { id: isEditing ? editingId : Date.now(), date: new Date().toISOString(), title: title.trim() || 'Nhật ký ' + new Date().toLocaleDateString('vi-VN'), body: body.trim(), tag: selTag, outlines };

    let newEntries;
    if (isEditing) {
      newEntries = entries.map(e => e.id === editingId ? entryData : e);
    } else {
      newEntries = [entryData, ...entries];
    }

    setEntries(newEntries);
    saveToLS(DIARY_KEY, newEntries);
    setTitle(''); setBody(''); setOutlines(['', '', '']); setEditingId(null); setDrafting(false); localStorage.removeItem(DRAFT_DIARY);
    toastMessage(isEditing ? 'Đã sửa bài nhật ký thật gọn gàng! ✏️' : 'Đã lưu nhật ký! 📖')
  }

  const handleEdit = (e) => {
    setTitle(e.title);
    setBody(e.body);
    setSelTag(typeof e.tag === 'string' ? (DIARY_TAGS.find(t => t.label === e.tag) || DIARY_TAGS[0]) : e.tag);
    setOutlines(e.outlines || ['', '', '']);
    setEditingId(e.id);
    setDrafting(true);
    // Cuộn lên form nhap
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const handleCancelEdit = () => {
    setTitle(''); setBody(''); setOutlines(['', '', '']); setEditingId(null); setDrafting(false);
  }

  const handleDelete = (id) => {
    const entryToDelete = entries.find(e => e.id === id);
    if (!entryToDelete) return;

    const confirmDelete = window.confirm("Tỷ có chắc muốn xóa bài nhật ký này không?");
    if (confirmDelete) {
      const newEntries = entries.filter(e => e.id !== id);
      setEntries(newEntries);
      saveToLS(DIARY_KEY, newEntries);

      const currentTrash = loadTrash()
      const trashItem = { ...entryToDelete, deletedAt: new Date().toISOString(), type: 'diary' }
      saveToLS(TRASH_KEY, [trashItem, ...currentTrash])

      toastMessage('Đã chuyển bài viết vào thùng rác. Tỷ có thể khôi phục nó!', {
        label: 'Hoàn tác',
        onClick: () => {
          const restoredEntries = [entryToDelete, ...newEntries].sort((a, b) => new Date(b.date) - new Date(a.date));
          setEntries(restoredEntries);
          saveToLS(DIARY_KEY, restoredEntries);

          const newTrash = loadTrash().filter(t => t.id !== id);
          saveToLS(TRASH_KEY, newTrash);
        }
      });

      if (onDeleteDiary) onDeleteDiary(id);
    }
  }

  const filteredEntries = (filter === 'Tất cả' ? entries : entries.filter(e => (typeof e.tag === 'string' ? e.tag : e.tag?.label) === filter))
    .filter(e => !searchQuery || e.title.toLowerCase().includes(searchQuery.toLowerCase()) || e.body.toLowerCase().includes(searchQuery.toLowerCase()))

  return (
    <div className={`diary-section ${focusMode && drafting ? 'focus-mode-active' : ''}`}><div className="section-header" style={{ justifyContent: 'space-between' }}><div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}><NotebookPen size={22} color="var(--blue)" /><h2>Nhật Ký LanMan</h2></div>{!focusMode && <button className="btn-post" onClick={() => editingId !== null ? handleCancelEdit() : setDrafting(d => !d)}>{drafting ? <X size={15} /> : <PlusCircle size={15} />} {editingId !== null ? 'Hủy sửa' : 'Viết mới'}</button>}</div>
      <AnimatePresence>{drafting && <motion.div className={`diary-form remedy-form ${focusMode ? 'zen-focus' : ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><div className="remedy-header"><div className="remedy-title"><Target size={16} /> Dàn ý bài viết</div><div style={{ display: 'flex', gap: '0.5rem' }}><button className="focus-btn" onClick={() => setFocusMode(!focusMode)}><Brain size={16} /> {focusMode ? 'Thoát' : 'Focus'}</button><button className="cheer-btn" onClick={() => toastMessage("Tỷ của Muội lãng mạn nhất đời! ✨")}><Smile size={16} /></button></div></div><div className="outline-row">{outlines.map((o, i) => <input key={i} className="outline-input" placeholder={`Ý ${i + 1}`} value={o} onChange={e => { const n = [...outlines]; n[i] = e.target.value; setOutlines(n) }} />)}</div><input className="diary-input-title" placeholder="Tiêu đề..." value={title} onChange={e => setTitle(e.target.value)} /><textarea className="diary-input-body" placeholder="Viết đi tỷ..." value={body} onChange={e => setBody(e.target.value)} rows={6} /><div className="diary-tag-row" style={{ flexWrap: 'wrap' }}>{DIARY_TAGS.map(t => <button key={t.label} className={`diary-tag-btn ${selTag.label === t.label ? 'active' : ''}`} style={{ '--tc': t.color }} onClick={() => setSelTag(t)}>{t.label}</button>)}</div><button className="btn-post" style={{ alignSelf: 'flex-end' }} onClick={handleSave}>{editingId !== null ? 'Cập nhật bài viết 💾' : 'Ghi vào sử sách 📖'}</button></motion.div>}</AnimatePresence>
      <div className="diary-filter-row">{['Tất cả', ...DIARY_TAGS.map(t => t.label)].map(t => <button key={t} className={`filter-pill ${filter === t ? 'active' : ''}`} onClick={() => setFilter(t)}>{t}</button>)}</div>
      <div className="diary-grid">{filteredEntries.map(e => <div key={e.id} className="diary-card"><h3>{e.title}</h3><p>{e.body}</p>
        <div className="diary-card-actions" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="diary-action share" onClick={() => onShareToFeed(e.body, 'Chia sẻ', `📖 ${e.title}`)}><Share2 size={14} /> Chia sẻ</button>
            <button className="diary-action" style={{ background: 'var(--bg-hover)' }} onClick={() => handleEdit(e)}><Edit2 size={14} /> Sửa</button>
            <button className="diary-action" style={{ background: 'var(--bg-hover)' }} onClick={() => { navigator.clipboard.writeText(`${e.title}\n\n${e.body}`); toastMessage('Đã sao chép bài viết! 💅') }}><Copy size={14} /> Chép</button>
          </div>
          <button className="diary-action delete" style={{ color: 'var(--red)', border: 'none', background: 'none', cursor: 'pointer', padding: '0.25rem', opacity: 0.7 }} onClick={() => handleDelete(e.id)} title="Xóa nhật ký này"><Trash2 size={16} /></button>
        </div>
      </div>)}</div></div>
  )
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('tuyet-auth') === 'true'
  })
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const handleLogin = (e) => {
    e.preventDefault()
    if (password === 'tuyet2k5') {
      setIsAuthenticated(true)
      localStorage.setItem('tuyet-auth', 'true')
      setPasswordError('')
    } else {
      setPasswordError('Mật khẩu không đúng!')
    }
  }

  const handleLogout = () => {
    setIsAuthenticated(false)
    localStorage.removeItem('tuyet-auth')
    setPassword('')
  }

  if (!isAuthenticated) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: 'white',
            padding: 'clamp(1.5rem, 5vw, 2.5rem)',
            borderRadius: '20px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            width: '100%',
            maxWidth: '400px',
            margin: '0 1rem'
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <Sparkles size={40} color="#667eea" style={{ marginBottom: '1rem' }} />
            <h2 style={{ margin: 0, color: '#333', fontSize: '1.5rem' }}>PanPan 🌸</h2>
            <p style={{ color: '#666', marginTop: '0.5rem' }}>Nhập mật khẩu để tiếp tục</p>
          </div>
          <form onSubmit={handleLogin}>
            <input
              type="password"
              placeholder="Mật khẩu..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: '100%',
                padding: '0.875rem 1rem',
                border: passwordError ? '2px solid #ef4444' : '2px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '1rem',
                outline: 'none',
                marginBottom: '0.5rem',
                boxSizing: 'border-box'
              }}
            />
            {passwordError && (
              <p style={{ color: '#ef4444', fontSize: '0.875rem', marginBottom: '1rem' }}>{passwordError}</p>
            )}
            <button
              type="submit"
              style={{
                width: '100%',
                padding: '0.875rem',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '1rem',
                fontWeight: 'bold',
                cursor: 'pointer',
                transition: 'transform 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.transform = 'scale(1.02)'}
              onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            >
              Đăng nhập
            </button>
          </form>
        </motion.div>
      </div>
    )
  }

  const [tab, setTab] = useState(() => loadFromSS(TAB_KEY) || 'feed')
  const [posts, setPosts] = useState(loadPosts)
  const [globalSearch, setGlobalSearch] = useState('')
  const [toast, setToast] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const showToast = (msg, action = null) => {
    setToast({ msg, action })
    setTimeout(() => setToast(current => current?.msg === msg ? null : current), 5000)
  }

  useEffect(() => {
    saveToSS(TAB_KEY, tab)
  }, [tab])

  useEffect(() => {
    saveToLS(POSTS_KEY, posts)
  }, [posts])

  useEffect(() => {
    // Auto cleanup logic
    const msInDay = 24 * 60 * 60 * 1000;
    const currentTrash = loadTrash()
    const cleanedTrash = currentTrash.filter(item => {
      const elapsed = Date.now() - item.deletedAt
      return elapsed < 30 * msInDay
    })
    if (cleanedTrash.length !== currentTrash.length) {
      saveToLS(TRASH_KEY, cleanedTrash)
      console.log('Auto-cleaned older trash items')
    }
  }, [])

  const handleRestorePost = (item) => {
    const originalPost = { ...item }; delete originalPost.type; delete originalPost.deletedAt;
    setPosts(prev => [...prev, originalPost].sort((a, b) => b.id - a.id))
    const freshTrash = loadTrash().filter(i => i.id !== item.id)
    saveToLS(TRASH_KEY, freshTrash)
    showToast('Đã khôi phục Tâm Sự 🌸')
  }

  const handleRestoreDiary = (item) => {
    const originalEntry = { ...item }; delete originalEntry.type; delete originalEntry.deletedAt;
    const currentDiary = loadDiary()
    const restored = [...currentDiary, originalEntry].sort((a, b) => new Date(b.date) - new Date(a.date))
    saveToLS(DIARY_KEY, restored)
    const freshTrash = loadTrash().filter(i => i.id !== item.id)
    saveToLS(TRASH_KEY, freshTrash)
    showToast('Đã khôi phục Nhật Ký 📖')
  }

  const handlePermanentDelete = (id) => {
    const freshTrash = loadTrash().filter(i => i.id !== id)
    saveToLS(TRASH_KEY, freshTrash)
    // Tigger update
    setTab('trash')
    showToast('Đã dọn dẹp biến mất vĩnh viễn! 🌪️')
  }

  const handleExportData = () => {
    const data = {
      [DIARY_KEY]: loadFromLS(DIARY_KEY),
      [WORDS_KEY]: loadFromLS(WORDS_KEY),
      [POSTS_KEY]: loadFromLS(POSTS_KEY),
      [PINNED_KEY]: loadFromLS(PINNED_KEY),
      [TRASH_KEY]: loadFromLS(TRASH_KEY),
      "exportDate": new Date().toISOString()
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Tuyet_Backup_${new Date().toLocaleDateString('vi-VN').replace(/\//g, '-')}.panpan`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast('Đã tải gói sao lưu về máy! 💾')
  }

  const handleImportData = (file) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result)
        if (data[DIARY_KEY] && Array.isArray(data[DIARY_KEY])) saveToLS(DIARY_KEY, data[DIARY_KEY])
        if (data[WORDS_KEY] && Array.isArray(data[WORDS_KEY])) saveToLS(WORDS_KEY, data[WORDS_KEY])
        if (data[POSTS_KEY] && Array.isArray(data[POSTS_KEY])) saveToLS(POSTS_KEY, data[POSTS_KEY])
        if (data[PINNED_KEY] && Array.isArray(data[PINNED_KEY])) saveToLS(PINNED_KEY, data[PINNED_KEY])
        if (data[TRASH_KEY] && Array.isArray(data[TRASH_KEY])) saveToLS(TRASH_KEY, data[TRASH_KEY])

        showToast('Đã phục hồi dữ liệu thành công! 🔄 Đang tải lại trang...', {
          label: 'OK',
          onClick: () => window.location.reload()
        })
        setTimeout(() => window.location.reload(), 2000)
      } catch {
        showToast('Ôi, file sao lưu bị trục trặc rồi tỷ ơi! ❌')
      }
    }
    reader.readAsText(file)
  }

  const handleLike = id => setPosts(p => p.map(x => x.id === id ? { ...x, liked: !x.liked, likes: x.liked ? x.likes - 1 : x.likes + 1 } : x))
  const handleUpdatePost = (id, newText) => {
    setPosts(p => p.map(x => x.id === id ? { ...x, text: newText } : x))
    showToast('Đã cập nhật Tâm Sự! ✏️')
  }
  const handleCommentPost = (id, commentText) => {
    setPosts(p => p.map(x => x.id === id ? {
      ...x,
      commentsList: [...(x.commentsList || []), { id: Date.now(), author: 'Tuyết Tỷ', text: commentText, timestamp: Date.now() }]
    } : x))
  }
  const handleDeletePost = id => {
    const postToDelete = posts.find(x => x.id === id)
    if (!postToDelete) return

    const confirmDelete = window.confirm("Tỷ chắc chắn muốn xóa không?")
    if (confirmDelete) {
      setPosts(p => p.filter(x => x.id !== id))

      const trashedPost = { ...postToDelete, type: 'post', deletedAt: Date.now() }
      const newTrash = [trashedPost, ...loadTrash()]
      saveToLS(TRASH_KEY, newTrash)

      showToast('Đã chuyển bài viết vào Kho Lưu Trữ! 💥', {
        label: 'Hoàn tác (Undo)',
        onClick: () => {
          setPosts(prev => {
            const restored = [...prev, postToDelete].sort((a, b) => b.id - a.id)
            return restored
          })
          const freshTrash = loadTrash().filter(i => i.id !== trashedPost.id);
          saveToLS(TRASH_KEY, freshTrash);
          showToast('Đã khôi phục bài viết! ✨')
        }
      })
    }
  }

  const handleDeleteDiary = (item) => {
    const newTrash = [item, ...loadTrash()]
    saveToLS(TRASH_KEY, newTrash)
  }

  const handleShareToDiary = (w) => { 
    const currentDiary = loadDiary()
    const entry = { id: Date.now(), date: new Date().toISOString(), title: `Học: ${w.traditional}`, body: `${w.traditional}\n${w.pinyinTW}\nNghĩa: ${w.meaning}`, tag: DIARY_TAGS[0] }
    const updated = [entry, ...currentDiary]
    saveToLS(DIARY_KEY, updated)
    showToast('Đã chép vào Nhật ký! 📖') 
  }
  const handleShareToFeed = (body, tag, title) => {
    setPosts([{ id: Date.now(), author: 'PanPan', time: 'Vừa xong', tag: tag, text: `${title}\n\n${body}`, likes: 0, comments: 0 }, ...posts])
    setTab('feed')
    showToast('Đã chia sẻ lên Tâm Sự! ✨')
  }

  return (
    <div className="app">
      <AnimatePresence>
        {toast && (
          <motion.div className="toast" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <CheckCircle2 size={16} /> {toast.msg}
            </div>
            {toast.action && (
              <button
                onClick={() => { toast.action.onClick(); setToast(null) }}
                style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', padding: '0.2rem 0.6rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}
              >
                {toast.action.label}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <nav className="navbar" style={{ zIndex: 10001 }}>
        <div className="logo"><Sparkles size={18} /><span>PanPan</span></div>
        
        {/* Desktop Navigation */}
        <div className="desktop-nav">
          <div style={{ position: 'relative', flex: 1, maxWidth: '300px', margin: '0 1rem' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-soft)' }} />
            <input
              type="text"
              placeholder="Tìm kiếm..."
              value={globalSearch}
              onChange={e => setGlobalSearch(e.target.value)}
              style={{ width: '100%', padding: '0.5rem 1rem 0.5rem 2rem', borderRadius: '20px', border: '1px solid var(--border)', background: 'var(--bg-main)', outline: 'none', fontSize: '0.9rem' }}
            />
          </div>
          <div className="nav-tabs">{[{ key: 'feed', label: 'Tâm Sự' }, { key: 'diary', label: 'Nhật Ký' }, { key: 'chinese', label: 'Tiếng Trung' }, { key: 'mirror', label: 'Gương Thần' }, { key: 'healing', label: 'Chữa Lành' }, { key: 'it', label: 'Học IT' }, { key: 'trash', label: 'Kho Lưu Trữ' }].map(t => <button key={t.key} className={`nav-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>{tab === t.key && <motion.span className="tab-indicator" layoutId="tab-bg" />}{t.label}</button>)}</div>
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: 'var(--text-soft)', cursor: 'pointer', padding: '0.5rem', marginLeft: '1rem' }} title="Đăng xuất">
            <Ghost size={18} />
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button 
          className="mobile-menu-btn"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          style={{ 
            background: 'none', 
            border: 'none', 
            color: 'var(--text)', 
            cursor: 'pointer', 
            padding: '0.5rem',
            display: 'none'
          }}
        >
          <Menu size={24} />
        </button>

        {/* Mobile Menu Dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div 
              className="mobile-menu"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              style={{
                position: 'absolute',
                top: '100%',
                left: '0',
                right: '0',
                background: 'var(--white95)',
                backdropFilter: 'blur(20px)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem',
                marginTop: '0.5rem',
                display: 'none'
              }}
            >
              <div style={{ marginBottom: '1rem' }}>
                <input
                  type="text"
                  placeholder="Tìm kiếm..."
                  value={globalSearch}
                  onChange={e => setGlobalSearch(e.target.value)}
                  style={{ 
                    width: '100%', 
                    padding: '0.75rem 1rem', 
                    borderRadius: 'var(--radius-sm)', 
                    border: '1px solid var(--border)', 
                    background: 'white',
                    outline: 'none', 
                    fontSize: '0.9rem',
                    marginBottom: '1rem'
                  }}
                />
              </div>
              <div className="mobile-nav-tabs">
                {[{ key: 'feed', label: 'Tâm Sự' }, { key: 'diary', label: 'Nhật Ký' }, { key: 'chinese', label: 'Tiếng Trung' }, { key: 'mirror', label: 'Gương Thần' }, { key: 'healing', label: 'Chữa Lành' }, { key: 'it', label: 'Học IT' }, { key: 'trash', label: 'Kho Lưu Trữ' }].map(t => (
                  <button 
                    key={t.key} 
                    className={`mobile-nav-tab ${tab === t.key ? 'active' : ''}`}
                    onClick={() => {
                      setTab(t.key)
                      setMobileMenuOpen(false)
                    }}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '0.75rem 1rem',
                      background: tab === t.key ? 'var(--blue)' : 'transparent',
                      color: tab === t.key ? 'white' : 'var(--text)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      textAlign: 'left',
                      fontSize: '0.9rem',
                      cursor: 'pointer',
                      marginBottom: '0.5rem',
                      transition: 'var(--transition)'
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button 
                onClick={handleLogout}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  width: '100%',
                  padding: '0.75rem 1rem',
                  background: 'rgba(255, 80, 80, 0.1)',
                  color: '#e05555',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  textAlign: 'left',
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  marginTop: '0.5rem'
                }}
              >
                <Ghost size={16} /> Đăng xuất
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
      <main className="main-content"><AnimatePresence mode="wait">
        {tab === 'feed' && <motion.div key="f" className="feed-layout"><div className="feed-main"><ComposeBox onPost={(t, g) => { const now = Date.now(); setPosts([{ id: now, timestamp: now, author: 'Tuyết Tỷ', tag: g, text: t, likes: 0, commentsList: [] }, ...posts]) }} />{posts.filter(p => p.text.toLowerCase().includes(globalSearch.toLowerCase()) || p.author.toLowerCase().includes(globalSearch.toLowerCase())).map((p, i) => <ConfessionCard key={p.id} post={p} onLike={handleLike} onDelete={handleDeletePost} onUpdate={handleUpdatePost} onComment={handleCommentPost} toastMessage={showToast} index={i} />)}</div><PinnedSidebar onExport={handleExportData} onImport={handleImportData} /></motion.div>}
        {tab === 'diary' && <motion.div key="d" className="feed-layout"><div className="feed-main"><DiarySection searchQuery={globalSearch} onShareToFeed={handleShareToFeed} onDeleteDiary={handleDeleteDiary} toastMessage={showToast} /></div><DiarySidebar /></motion.div>}
        {tab === 'chinese' && <motion.div key="c" className="feed-layout"><div className="feed-main"><ChineseSection searchQuery={globalSearch} onShareToDiary={handleShareToDiary} toastMessage={showToast} /></div><StudySidebar /></motion.div>}
        {tab === 'mirror' && <motion.div key="m" className="feed-layout"><div className="feed-main"><MirrorSection searchQuery={globalSearch} toastMessage={showToast} /></div><MirrorSidebar /></motion.div>}
        {tab === 'healing' && <motion.div key="h" className="feed-layout">
          <div className="feed-main">
            <HealingSection toastMessage={showToast} />
            <EnergyTracker toastMessage={showToast} />
            <PossibleWins toastMessage={showToast} />
          </div>
          <HealingSidebar />
        </motion.div>}
        {tab === 'it' && <motion.div key="it" className="feed-layout"><div className="feed-main"><ITSection toastMessage={showToast} /></div><ITSidebar /></motion.div>}
        {tab === 'trash' && <motion.div key="t" className="feed-layout"><div className="feed-main"><TrashSection onRestorePost={handleRestorePost} onRestoreDiary={handleRestoreDiary} onPermanentDelete={handlePermanentDelete} toastMessage={showToast} /></div></motion.div>}
      </AnimatePresence></main>
      <footer className="footer"><Sparkles size={16} color="var(--blue)" /> <span>PanPan 🌸 阿雪來啦！！！</span></footer>
    </div>
  )
}
