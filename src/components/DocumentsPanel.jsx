import { useEffect, useRef, useState } from 'react';
import { auth } from '../lib/firebase';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const authHeaders = async () => {
  const token = await auth.currentUser?.getIdToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const DocumentsPanel = ({ onBack }) => {
  const [docs, setDocs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const fileRef = useRef(null);

  const load = async () => {
    const res = await fetch(`${API_URL}/api/admin/documents`, {
      headers: await authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Hindi ma-load ang listahan.');
    setDocs(data.documents);
  };

  useEffect(() => {
    load().catch((err) => setMsg(err.message));
  }, []);

  const upload = async (e) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return;

    setBusy(true);
    setMsg('Binabasa ang PDF...');
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(`${API_URL}/api/admin/documents`, {
        method: 'POST',
        headers: await authHeaders(),
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Hindi na-upload.');
      setMsg(`Tapos na: ${data.chunkCount} bahagi ang nabasa.`);
      fileRef.current.value = '';
      await load();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Burahin ang dokumentong ito?')) return;
    const res = await fetch(`${API_URL}/api/admin/documents/${id}`, {
      method: 'DELETE',
      headers: await authHeaders(),
    });
    if (!res.ok) return setMsg('Hindi nabura.');
    await load();
  };

  return (
    <div className="min-h-screen bg-[#f3f3f5] p-6 text-[#141736]">
      <div className="mx-auto max-w-3xl space-y-5">
        <header className="flex items-center justify-between">
          <h1 className="text-lg font-bold">Documents</h1>
          <button
            type="button"
            onClick={onBack}
            className="rounded-full bg-white px-4 py-2 text-xs font-semibold shadow-sm"
          >
            Back
          </button>
        </header>

        <form
          onSubmit={upload}
          className="flex flex-wrap items-center gap-3 rounded-[24px] bg-white p-5 shadow-[0_8px_30px_rgba(20,23,54,0.03)]"
        >
          <input ref={fileRef} type="file" accept="application/pdf" className="text-sm" />
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-[#cce2ff] px-5 py-2 text-xs font-semibold disabled:opacity-40"
          >
            {busy ? 'Binabasa...' : 'Upload PDF'}
          </button>
          {msg && <p className="w-full text-xs text-slate-500">{msg}</p>}
        </form>

        <section className="space-y-3">
          {docs.length === 0 && <p className="text-sm text-slate-400">Wala pang dokumento.</p>}
          {docs.map((d) => (
            <div
              key={d.id}
              className="flex items-center justify-between rounded-[20px] bg-white p-4 shadow-[0_8px_30px_rgba(20,23,54,0.03)]"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{d.title}</p>
                <p className="text-xs text-slate-400">{d.chunkCount} bahagi</p>
              </div>
              <button
                type="button"
                onClick={() => remove(d.id)}
                className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600"
              >
                Delete
              </button>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};

export default DocumentsPanel;