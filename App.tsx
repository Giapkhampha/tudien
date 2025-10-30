
import React, { useState, useEffect, useRef } from 'react';
import { SearchForm } from './components/SearchForm';
import { ResultCard } from './components/ResultCard';
import { fetchDictionaryEntry, generateImage } from './services/geminiService';
import { DictionaryEntry } from './types';
import { LoadingSpinner } from './components/LoadingSpinner';
import { ErrorMessage } from './components/ErrorMessage';

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const App: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState<string>('con chó');
  const [includeImage, setIncludeImage] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DictionaryEntry | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [micSupported, setMicSupported] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);

  const handleSearch = async (termOverride?: string) => {
    const term = typeof termOverride === 'string' ? termOverride : searchTerm;
    if (!term.trim()) {
      setError('Please enter a word to search.');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const entryData = await fetchDictionaryEntry(term);
      
      let finalResult: DictionaryEntry = entryData;

      if (includeImage && entryData.word) {
        try {
          const imageUrl = await generateImage(entryData.word);
          finalResult = { ...entryData, imageUrl };
        } catch (imageError) {
          console.error("Image generation failed:", imageError);
        }
      }
      
      setResult(finalResult);

    } catch (err) {
      console.error(err);
      setError('Failed to fetch dictionary entry. The AI may be unable to process this word. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setMicSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'vi-VN';

      recognition.onstart = () => setIsRecording(true);
      recognition.onend = () => setIsRecording(false);
      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setError(`Speech recognition error: ${event.error}`);
        setIsRecording(false);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (event.results[0].isFinal) {
          setSearchTerm(transcript);
          handleSearch(transcript);
        }
      };
      
      recognitionRef.current = recognition;
    } else {
      setMicSupported(false);
      console.log("Speech recognition not supported in this browser.");
    }
  }, []);

  const handleMicClick = () => {
    if (!recognitionRef.current) return;

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      setSearchTerm('');
      recognitionRef.current.start();
    }
  };


  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800">
      <header className="bg-slate-800 text-white p-4 shadow-md">
        <div className="container mx-auto">
          <h1 className="text-lg font-semibold">Từ điển AI Anh-Việt-Anh</h1>
        </div>
      </header>

      <main className="container mx-auto p-4 md:p-8">
        <div className="text-center mb-8">
          <h2 className="text-4xl md:text-5xl font-bold text-slate-900">
            Từ điển AI <span className="text-blue-600">Anh-Việt & Việt-Anh</span>
          </h2>
          <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">
            Nhập một từ tiếng Anh hoặc tiếng Việt để tra cứu ý nghĩa, ví dụ, phát âm và hình ảnh minh họa.
          </p>
        </div>

        <SearchForm
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          includeImage={includeImage}
          setIncludeImage={setIncludeImage}
          onSearch={() => handleSearch()}
          isLoading={isLoading}
          isRecording={isRecording}
          micSupported={micSupported}
          onMicClick={handleMicClick}
        />

        <div className="mt-8 max-w-5xl mx-auto">
          {isLoading && <LoadingSpinner />}
          {error && <ErrorMessage message={error} />}
          {result && !isLoading && <ResultCard result={result} />}
        </div>
      </main>
    </div>
  );
};

export default App;