
import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Header } from './components/Header';
import { FileUpload } from './components/FileUpload';
import { ContactCard } from './components/ContactCard';
import { Spinner } from './components/Spinner';
import { ErrorAlert } from './components/ErrorAlert';
import { InstructionCard } from './components/InstructionCard';
import { CameraView } from './components/CameraView';
import { SavedContactsList } from './components/SavedContactsList';
import { extractContactInfoFromImages, researchCompany } from './services/geminiService';
import { 
  auth, 
  db, 
  googleProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  collection, 
  addDoc, 
  query, 
  where, 
  onSnapshot, 
  deleteDoc, 
  doc, 
  orderBy,
  handleFirestoreError,
  OperationType,
  User
} from './services/firebase';
import type { ContactInfo, CompanyResearch } from './types';
import { Sparkles, Trash2, ArrowRight, History, Plus } from 'lucide-react';

const PdfIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
    </svg>
);

const App: React.FC = () => {
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [frontPreviewUrl, setFrontPreviewUrl] = useState<string | null>(null);
  const [backPreviewUrl, setBackPreviewUrl] = useState<string | null>(null);
  const [frontBase64, setFrontBase64] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<ContactInfo | null>(null);
  const [companyResearch, setCompanyResearch] = useState<CompanyResearch | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isResearching, setIsResearching] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [cameraSide, setCameraSide] = useState<'front' | 'back'>('front');
  const [user, setUser] = useState<User | null>(null);
  const [savedContacts, setSavedContacts] = useState<ContactInfo[]>([]);
  const [showSavedList, setShowSavedList] = useState<boolean>(false);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setSavedContacts([]);
      }
    });
    return () => unsubscribe();
  }, []);

  // Firestore Listener for Saved Contacts
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'contacts'),
      where('uid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const contacts: ContactInfo[] = [];
      snapshot.forEach((doc) => {
        contacts.push({ id: doc.id, ...doc.data() } as ContactInfo);
      });
      setSavedContacts(contacts);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'contacts');
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Login failed", err);
      setError("Failed to sign in. Please try again.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setShowSavedList(false);
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  const handleSaveToDb = async (contact: ContactInfo) => {
    if (!user) return;
    
    try {
      const contactToSave = {
        ...contact,
        uid: user.uid,
        createdAt: Date.now(),
      };
      // Remove id if it exists (e.g. if saving a previously saved contact)
      const { id, ...data } = contactToSave;
      await addDoc(collection(db, 'contacts'), data);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'contacts');
    }
  };

  const handleDeleteContact = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'contacts', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `contacts/${id}`);
    }
  };

  const handleSelectSavedContact = (contact: ContactInfo) => {
    setExtractedData(contact);
    setShowSavedList(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetState = () => {
    setFrontFile(null);
    setBackFile(null);
    setFrontPreviewUrl(null);
    setBackPreviewUrl(null);
    setFrontBase64(null);
    setExtractedData(null);
    setCompanyResearch(null);
    setError(null);
    setIsLoading(false);
    setIsResearching(false);
  };

  const handleFileChange = useCallback(async (file: File | null, side: 'front' | 'back') => {
    if (!file) {
      if (side === 'front') {
        setFrontFile(null);
        setFrontPreviewUrl(null);
        setFrontBase64(null);
      } else {
        setBackFile(null);
        setBackPreviewUrl(null);
      }
      return;
    }

    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
        setError('Invalid file type. Please upload an image (PNG, JPG) or PDF.');
        return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
        const url = reader.result as string;
        if (side === 'front') {
            setFrontFile(file);
            setFrontPreviewUrl(url);
            if (file.type.startsWith('image/')) {
                setFrontBase64(url.split(',')[1]);
            } else {
                setFrontBase64(null);
            }
        } else {
            setBackFile(file);
            setBackPreviewUrl(url);
        }
    };
    reader.onerror = () => {
        setError("Failed to read the file.");
    }
    reader.readAsDataURL(file);
  }, []);

  const handleProcess = async () => {
    if (!frontFile && !backFile) {
        setError("Please upload at least one side of the business card.");
        return;
    }

    setIsLoading(true);
    setError(null);
    setExtractedData(null);
    setCompanyResearch(null);

    try {
        const filesToProcess = [];
        if (frontFile) filesToProcess.push(frontFile);
        if (backFile) filesToProcess.push(backFile);

        const data = await extractContactInfoFromImages(filesToProcess);
        if (data) {
            setExtractedData(data);
            
            // Start company research in parallel or sequence
            if (data.company) {
              setIsResearching(true);
              researchCompany(data.company).then(research => {
                setCompanyResearch(research);
                setExtractedData(prev => prev ? { ...prev, research } : null);
                setIsResearching(false);
              }).catch(() => {
                setIsResearching(false);
              });
            }
        } else {
            setError('Could not extract any information. Please try clearer files.');
        }
    } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred during analysis.');
    } finally {
        setIsLoading(false);
    }
  };

  const handleCapture = useCallback((blob: Blob | null) => {
    setIsCameraOpen(false);
    if (blob) {
      const capturedFile = new File([blob], `capture-${cameraSide}-${Date.now()}.jpeg`, { type: 'image/jpeg' });
      handleFileChange(capturedFile, cameraSide);
    }
  }, [handleFileChange, cameraSide]);

  const openCamera = (side: 'front' | 'back') => {
    setCameraSide(side);
    setIsCameraOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#18181B] selection:bg-indigo-100 selection:text-indigo-900 font-sans">
      <Header user={user} onLogin={handleLogin} onLogout={handleLogout} />
      
      <main className="container mx-auto px-4 py-12 lg:py-20">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row gap-16 items-start">
            
            {/* Left Column: Input & Controls */}
            <div className="w-full lg:w-1/2 space-y-12">
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-bold uppercase tracking-widest border border-indigo-100">
                    <Sparkles size={14} />
                    <span>AI-Powered Scanner</span>
                  </div>
                  
                  {user && (
                    <button
                      onClick={() => setShowSavedList(!showSavedList)}
                      className="flex items-center gap-2 text-xs font-bold text-zinc-500 hover:text-indigo-600 transition-colors uppercase tracking-widest"
                    >
                      {showSavedList ? <Plus size={16} /> : <History size={16} />}
                      {showSavedList ? 'New Scan' : `View Saved (${savedContacts.length})`}
                    </button>
                  )}
                </div>
                
                <h1 className="text-5xl lg:text-6xl font-black tracking-tight text-zinc-900 leading-[0.9]">
                  {showSavedList ? 'Your Saved' : 'Turn cards into'} <span className="text-indigo-600">{showSavedList ? 'Contacts' : 'contacts'}</span> {showSavedList ? '' : 'instantly.'}
                </h1>
                <p className="text-zinc-500 text-xl max-w-md leading-relaxed">
                  {showSavedList 
                    ? 'Manage and access all your previously scanned business cards.' 
                    : 'Upload both sides for the most accurate extraction. Our AI handles the rest.'}
                </p>
              </motion.div>

              <AnimatePresence mode="wait">
                {showSavedList ? (
                  <motion.div
                    key="saved-list"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                  >
                    <SavedContactsList 
                      contacts={savedContacts} 
                      onDelete={handleDeleteContact} 
                      onSelect={handleSelectSavedContact} 
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="upload-controls"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-8"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 ml-1">Front Side</p>
                        <FileUpload 
                          onFileChange={(file) => handleFileChange(file, 'front')} 
                          disabled={isLoading} 
                          onOpenCamera={() => openCamera('front')}
                          label="Front Side"
                        />
                      </div>
                      <div className="space-y-3">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 ml-1">Back Side (Optional)</p>
                        <FileUpload 
                          onFileChange={(file) => handleFileChange(file, 'back')} 
                          disabled={isLoading} 
                          onOpenCamera={() => openCamera('back')}
                          label="Back Side"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <button
                        onClick={handleProcess}
                        disabled={isLoading || (!frontFile && !backFile)}
                        className="w-full sm:flex-1 inline-flex items-center justify-center gap-3 px-8 py-5 bg-zinc-900 text-white font-bold rounded-2xl shadow-2xl shadow-zinc-200 hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none transition-all transform active:scale-[0.98] group"
                      >
                        {isLoading ? (
                          <Spinner className="w-6 h-6" />
                        ) : (
                          <>
                            <Sparkles className="w-5 h-5 group-hover:animate-pulse" />
                            <span className="text-lg">Extract Details</span>
                            <ArrowRight className="w-5 h-5 ml-1 group-hover:translate-x-1 transition-transform" />
                          </>
                        )}
                      </button>
                      
                      {(frontFile || backFile) && (
                        <button
                          onClick={resetState}
                          disabled={isLoading}
                          className="w-full sm:w-auto p-5 bg-white border border-zinc-200 text-zinc-400 rounded-2xl hover:bg-zinc-50 hover:text-red-500 transition-all shadow-sm"
                          title="Reset everything"
                        >
                          <Trash2 className="w-6 h-6" />
                        </button>
                      )}
                    </div>

                    <AnimatePresence>
                      {(frontPreviewUrl || backPreviewUrl) && (
                        <motion.div 
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 20 }}
                          className="grid grid-cols-2 gap-6 pt-8 border-t border-zinc-100"
                        >
                          {frontPreviewUrl && (
                            <div className="space-y-2">
                              <div className="relative group overflow-hidden rounded-2xl border border-zinc-200 shadow-sm transition-all hover:shadow-md">
                                <img src={frontPreviewUrl} alt="Front" className="w-full aspect-[1.6/1] object-cover" />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <span className="text-white text-[10px] font-bold uppercase tracking-widest">Front View</span>
                                </div>
                              </div>
                            </div>
                          )}
                          {backPreviewUrl && (
                            <div className="space-y-2">
                              <div className="relative group overflow-hidden rounded-2xl border border-zinc-200 shadow-sm transition-all hover:shadow-md">
                                <img src={backPreviewUrl} alt="Back" className="w-full aspect-[1.6/1] object-cover" />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <span className="text-white text-[10px] font-bold uppercase tracking-widest">Back View</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right Column: Results & Feedback */}
            <div className="w-full lg:w-1/2 sticky top-24">
              <AnimatePresence mode="wait">
                {error && (
                  <motion.div 
                    key="error"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="mb-8"
                  >
                    <ErrorAlert message={error} onClose={() => setError(null)} />
                  </motion.div>
                )}

                {isLoading ? (
                  <motion.div 
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center py-32 space-y-8 bg-white rounded-[2.5rem] border border-zinc-100 shadow-xl shadow-zinc-100/50"
                  >
                    <div className="relative">
                      <div className="absolute inset-0 bg-indigo-500/20 blur-2xl rounded-full animate-pulse" />
                      <Spinner className="w-16 h-16 text-indigo-600 relative z-10" />
                    </div>
                    <div className="text-center space-y-2">
                      <p className="text-xl font-bold text-zinc-900">AI is reading your card</p>
                      <p className="text-zinc-500">Extracting names, numbers, and more...</p>
                    </div>
                  </motion.div>
                ) : extractedData ? (
                  <motion.div 
                    key="result"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <ContactCard 
                      contact={extractedData} 
                      cardImageBase64={frontBase64} 
                      onSave={handleSaveToDb}
                      isUserLoggedIn={!!user}
                      research={companyResearch}
                      isResearching={isResearching}
                    />
                  </motion.div>
                ) : (
                  <motion.div 
                    key="instruction"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <InstructionCard />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>
        </div>
      </main>
      
      {isCameraOpen && <CameraView onCapture={handleCapture} onClose={() => setIsCameraOpen(false)} />}
    </div>
  );
};

export default App;
