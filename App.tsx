import React, { useState, FormEvent, useEffect, useRef } from 'react';
import type { Learner, Pinpoint, DataPoint, PhaseChangeLine } from './types';
import GrowthChart from './components/GrowthChart';

type View = 'learners' | 'about';
type ScaleType = 'linear' | 'logarithmic';

// Declare global variables from CDN scripts for TypeScript
declare const html2canvas: any;

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<View>('learners');
  const [learners, setLearners] = useState<Learner[]>(() => {
    try {
      const savedLearners = localStorage.getItem('ptGrowthTrackerLearners');
      if (savedLearners) {
        return JSON.parse(savedLearners);
      }
    } catch (error) {
      console.error("Could not load learners from localStorage", error);
    }
    return [];
  });
  
  const [selectedLearnerId, setSelectedLearnerId] = useState<string | null>(null);
  const [selectedPinpointId, setSelectedPinpointId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('ptGrowthTrackerLearners', JSON.stringify(learners));
    } catch (error) {
      console.error("Could not save learners to localStorage", error);
    }
  }, [learners]);

  const addLearner = (name: string) => {
    if (!name.trim()) return;
    const newLearner: Learner = {
      id: Date.now().toString(),
      name: name.trim(),
      pinpoints: [],
    };
    setLearners([...learners, newLearner]);
  };

  const addPinpoint = (learnerId: string, name: string) => {
    if (!name.trim()) return;
    setLearners(learners.map(l => {
      if (l.id === learnerId) {
        const newPinpoint: Pinpoint = {
          id: Date.now().toString(),
          name: name.trim(),
          items: [],
          data: [],
          phaseChangeLines: [],
        };
        return { ...l, pinpoints: [...l.pinpoints, newPinpoint] };
      }
      return l;
    }));
  };

  const updatePinpointItems = (learnerId: string, pinpointId: string, items: string[]) => {
      setLearners(learners.map(l => {
          if (l.id === learnerId) {
              return {
                  ...l,
                  pinpoints: l.pinpoints.map(p => {
                      if (p.id === pinpointId) {
                          return { ...p, items };
                      }
                      return p;
                  })
              };
          }
          return l;
      }));
  };

  const addDataPoint = (learnerId: string, pinpointId: string, dataPoint: Omit<DataPoint, 'id'>) => {
    setLearners(learners.map(l => {
      if (l.id === learnerId) {
        return {
          ...l,
          pinpoints: l.pinpoints.map(p => {
            if (p.id === pinpointId) {
              const newDataPoint: DataPoint = { ...dataPoint, id: Date.now().toString() };
              return { ...p, data: [...p.data, newDataPoint] };
            }
            return p;
          })
        };
      }
      return l;
    }));
  };

  const addPhaseChangeLine = (learnerId: string, pinpointId: string, line: Omit<PhaseChangeLine, 'id'>) => {
      setLearners(learners.map(l => {
          if (l.id === learnerId) {
              return {
                  ...l,
                  pinpoints: l.pinpoints.map(p => {
                      if (p.id === pinpointId) {
                          const newLine: PhaseChangeLine = { ...line, id: Date.now().toString() };
                          return { ...p, phaseChangeLines: [...p.phaseChangeLines, newLine] };
                      }
                      return p;
                  })
              };
          }
          return l;
      }));
  };

  const selectedLearner = learners.find(l => l.id === selectedLearnerId);
  const selectedPinpoint = selectedLearner?.pinpoints.find(p => p.id === selectedPinpointId);

  const renderContent = () => {
    switch (activeView) {
      case 'learners':
        return <LearnersView 
                  learners={learners}
                  selectedLearner={selectedLearner}
                  selectedPinpoint={selectedPinpoint}
                  onSelectLearner={(id) => { setSelectedLearnerId(id); setSelectedPinpointId(null); }}
                  onSelectPinpoint={setSelectedPinpointId}
                  onAddLearner={addLearner}
                  onAddPinpoint={addPinpoint}
                  onAddDataPoint={addDataPoint}
                  onAddPhaseChangeLine={addPhaseChangeLine}
                  onUpdatePinpointItems={updatePinpointItems}
                />;
      case 'about':
        return <AboutView />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 text-gray-800">
      <header className="bg-white shadow-md">
        <nav className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <h1 className="text-2xl font-bold text-indigo-600">PT Growth Tracker</h1>
            <div className="flex space-x-2 sm:space-x-4">
              <NavButton active={activeView === 'learners'} onClick={() => setActiveView('learners')}>Learners & Charts</NavButton>
              <NavButton active={activeView === 'about'} onClick={() => setActiveView('about')}>About</NavButton>
            </div>
          </div>
        </nav>
      </header>
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        {renderContent()}
      </main>
    </div>
  );
};

const NavButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-150 ${
      active
        ? 'bg-indigo-100 text-indigo-700'
        : 'text-gray-500 hover:bg-gray-200 hover:text-gray-700'
    }`}
  >
    {children}
  </button>
);

interface LearnersViewProps {
    learners: Learner[];
    selectedLearner: Learner | undefined;
    selectedPinpoint: Pinpoint | undefined;
    onSelectLearner: (id: string) => void;
    onSelectPinpoint: (id: string) => void;
    onAddLearner: (name: string) => void;
    onAddPinpoint: (learnerId: string, name: string) => void;
    onAddDataPoint: (learnerId: string, pinpointId: string, dataPoint: Omit<DataPoint, 'id'>) => void;
    onAddPhaseChangeLine: (learnerId: string, pinpointId: string, line: Omit<PhaseChangeLine, 'id'>) => void;
    onUpdatePinpointItems: (learnerId: string, pinpointId: string, items: string[]) => void;
}

const ChartHeader: React.FC<{ learnerName: string; pinpointName: string; startDate: string | null; elements: string[] }> = ({ learnerName, pinpointName, startDate, elements }) => (
    <div className="border-b-2 border-gray-200 pb-4 mb-4">
        <div className="flex justify-between items-start text-sm text-gray-600">
            <div>
                <p><strong className="font-semibold">Target Area:</strong> {pinpointName}</p>
                <p><strong className="font-semibold">Elements:</strong> {elements.join(', ') || 'N/A'}</p>
                <p><strong className="font-semibold">Date Started:</strong> {startDate ? new Date(startDate).toLocaleDateString() : 'N/A'}</p>
            </div>
            <div className="text-right">
                <p className="font-semibold">Child Name:</p>
                <p className="text-lg font-bold text-gray-800">{learnerName}</p>
            </div>
        </div>
        <div className="text-center my-2">
            <h2 className="text-3xl font-bold text-teal-700 inline-flex items-center">
                Precision Teaching
                <span className="ml-2 bg-yellow-400 text-white rounded-full h-8 w-8 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                </span>
            </h2>
        </div>
    </div>
);

const DataPointsTable: React.FC<{data: DataPoint[]}> = ({data}) => {
    if (data.length === 0) return null;

    const sortedData = [...data].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return (
        <div className="bg-white p-4 rounded-lg shadow-md mt-6">
            <h3 className="text-lg font-semibold mb-4">Data Log</h3>
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                        <tr>
                            <th scope="col" className="px-4 py-3">Date</th>
                            <th scope="col" className="px-4 py-3 text-center">Corrects</th>
                            <th scope="col" className="px-4 py-3 text-center">Errors</th>
                            <th scope="col" className="px-4 py-3 text-center">Duration (s)</th>
                            <th scope="col" className="px-4 py-3 text-center">Corrects/min</th>
                            <th scope="col" className="px-4 py-3 text-center">Errors/min</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedData.map(dp => {
                            const correctRate = dp.duration > 0 ? ((dp.corrects / dp.duration) * 60).toFixed(3) : '0.000';
                            const errorRate = dp.duration > 0 ? ((dp.errors / dp.duration) * 60).toFixed(3) : '0.000';
                            return (
                                <tr key={dp.id} className="bg-white border-b hover:bg-gray-50">
                                    <td className="px-4 py-2 font-medium text-gray-900">{new Date(dp.date).toLocaleDateString()}</td>
                                    <td className="px-4 py-2 text-center">{dp.corrects}</td>
                                    <td className="px-4 py-2 text-center">{dp.errors}</td>
                                    <td className="px-4 py-2 text-center">{dp.duration}</td>
                                    <td className="px-4 py-2 text-center">{correctRate}</td>
                                    <td className="px-4 py-2 text-center">{errorRate}</td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};


const LearnersView: React.FC<LearnersViewProps> = ({ learners, selectedLearner, selectedPinpoint, onSelectLearner, onSelectPinpoint, onAddLearner, onAddPinpoint, onAddDataPoint, onAddPhaseChangeLine, onUpdatePinpointItems }) => {
    const [newLearnerName, setNewLearnerName] = useState('');
    const [newPinpointName, setNewPinpointName] = useState('');
    const [yAxisMax, setYAxisMax] = useState(20);
    const [scaleType, setScaleType] = useState<ScaleType>('linear');

    const handleAddLearner = (e: FormEvent) => {
        e.preventDefault();
        onAddLearner(newLearnerName);
        setNewLearnerName('');
    };

    const handleAddPinpoint = (e: FormEvent) => {
        e.preventDefault();
        if (selectedLearner) {
            onAddPinpoint(selectedLearner.id, newPinpointName);
            setNewPinpointName('');
        }
    };
    
    const startDate = selectedPinpoint?.data?.length ? [...selectedPinpoint.data].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0].date : null;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <aside className="lg:col-span-1 flex flex-col space-y-6">
                <div className="bg-white p-4 rounded-lg shadow-md">
                    <h2 className="text-lg font-semibold mb-3 border-b pb-2">Learners</h2>
                    <ul className="space-y-2">
                        {learners.map(learner => (
                            <li key={learner.id}>
                                <button onClick={() => onSelectLearner(learner.id)} className={`w-full text-left px-3 py-2 rounded-md text-sm ${selectedLearner?.id === learner.id ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-gray-100'}`}>
                                    {learner.name}
                                </button>
                            </li>
                        ))}
                    </ul>
                    <form onSubmit={handleAddLearner} className="mt-4 flex space-x-2">
                        <input type="text" value={newLearnerName} onChange={e => setNewLearnerName(e.target.value)} placeholder="New Learner Name" className="flex-grow block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                        <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm">Add</button>
                    </form>
                </div>
                {selectedLearner && (
                     <div className="bg-white p-4 rounded-lg shadow-md">
                        <h2 className="text-lg font-semibold mb-3 border-b pb-2">Pinpoints for {selectedLearner.name}</h2>
                        <ul className="space-y-2">
                            {selectedLearner.pinpoints.map(pinpoint => (
                                <li key={pinpoint.id}>
                                    <button onClick={() => onSelectPinpoint(pinpoint.id)} className={`w-full text-left px-3 py-2 rounded-md text-sm ${selectedPinpoint?.id === pinpoint.id ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-gray-100'}`}>
                                        {pinpoint.name}
                                    </button>
                                </li>
                            ))}
                        </ul>
                         <form onSubmit={handleAddPinpoint} className="mt-4 flex space-x-2">
                            <input type="text" value={newPinpointName} onChange={e => setNewPinpointName(e.target.value)} placeholder="New Pinpoint Name" className="flex-grow block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                            <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm">Add</button>
                        </form>
                    </div>
                )}
            </aside>
            <section className="lg:col-span-2">
                {selectedPinpoint && selectedLearner ? (
                    <div className="space-y-6">
                       <div className="bg-white p-4 rounded-lg shadow-md">
                           <ChartHeader learnerName={selectedLearner.name} pinpointName={selectedPinpoint.name} startDate={startDate} elements={selectedPinpoint.items} />
                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                               <div>
                                   <label htmlFor="scaleType" className="block text-sm font-medium text-gray-700">Chart Scale</label>
                                   <select id="scaleType" value={scaleType} onChange={e => {
                                       const newScale = e.target.value as ScaleType;
                                       setScaleType(newScale);
                                       if(newScale === 'logarithmic') setYAxisMax(1000);
                                       else setYAxisMax(20);
                                   }} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm">
                                       <option value="linear">Simple Growth (Linear)</option>
                                       <option value="logarithmic">Standard Celeration (Log)</option>
                                   </select>
                               </div>
                               <div>
                                   <label htmlFor="yAxisMax" className="block text-sm font-medium text-gray-700">Y-Axis Max (Levels)</label>
                                   <input type="number" id="yAxisMax" value={yAxisMax} onChange={e => setYAxisMax(parseInt(e.target.value) || 20)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                               </div>
                           </div>
                       </div>
                        <PinpointProbeGenerator 
                            pinpoint={selectedPinpoint}
                            onUpdateItems={(items) => onUpdatePinpointItems(selectedLearner.id, selectedPinpoint.id, items)}
                        />
                        <DataEntryForm pinpointName={selectedPinpoint.name} onSubmit={(data) => onAddDataPoint(selectedLearner.id, selectedPinpoint.id, data)} />
                        <PhaseChangeForm onSubmit={(data) => onAddPhaseChangeLine(selectedLearner.id, selectedPinpoint.id, data)} />
                        <GrowthChart data={selectedPinpoint.data} phaseChangeLines={selectedPinpoint.phaseChangeLines} yAxisMax={yAxisMax} scaleType={scaleType} />
                        <DataPointsTable data={selectedPinpoint.data} />
                    </div>
                ) : (
                    <div className="bg-white p-6 rounded-lg shadow-md h-full flex items-center justify-center">
                        <p className="text-gray-500">Select a learner and a pinpoint to view the chart and enter data.</p>
                    </div>
                )}
            </section>
        </div>
    );
};

const DataEntryForm: React.FC<{pinpointName: string; onSubmit: (data: Omit<DataPoint, 'id'>) => void}> = ({pinpointName, onSubmit}) => {
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [corrects, setCorrects] = useState('');
    const [errors, setErrors] = useState('');
    const [duration, setDuration] = useState('60');

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        onSubmit({
            date,
            corrects: parseInt(corrects) || 0,
            errors: parseInt(errors) || 0,
            duration: parseInt(duration) || 1,
        });
        setCorrects('');
        setErrors('');
    };
    
    return (
        <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold mb-4">Add Data for "{pinpointName}"</h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                <div className="md:col-span-2">
                    <label htmlFor="date" className="block text-sm font-medium text-gray-700">Date</label>
                    <input type="date" id="date" value={date} onChange={e => setDate(e.target.value)} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                </div>
                 <div>
                    <label htmlFor="corrects" className="block text-sm font-medium text-gray-700">Corrects</label>
                    <input type="number" id="corrects" value={corrects} onChange={e => setCorrects(e.target.value)} min="0" required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                </div>
                 <div>
                    <label htmlFor="errors" className="block text-sm font-medium text-gray-700">Errors</label>
                    <input type="number" id="errors" value={errors} onChange={e => setErrors(e.target.value)} min="0" required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                </div>
                <div>
                    <label htmlFor="duration" className="block text-sm font-medium text-gray-700">Duration (s)</label>
                    <input type="number" id="duration" value={duration} onChange={e => setDuration(e.target.value)} min="1" required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                </div>
                <button type="submit" className="w-full justify-center md:col-span-5 mt-2 md:mt-0 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                    Add Data Point
                </button>
            </form>
        </div>
    );
};

const PhaseChangeForm: React.FC<{onSubmit: (data: Omit<PhaseChangeLine, 'id'>) => void}> = ({onSubmit}) => {
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [label, setLabel] = useState('');

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if(!label.trim()) return;
        onSubmit({ date, label: label.trim() });
        setLabel('');
    };

    return (
        <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold mb-4">Add Phase Change Line</h3>
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4 items-end">
                <div className="flex-1 w-full">
                    <label htmlFor="phaseDate" className="block text-sm font-medium text-gray-700">Date</label>
                    <input type="date" id="phaseDate" value={date} onChange={e => setDate(e.target.value)} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                </div>
                <div className="flex-1 w-full">
                    <label htmlFor="phaseLabel" className="block text-sm font-medium text-gray-700">Label</label>
                    <input type="text" id="phaseLabel" value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g., 'New intervention'" required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                </div>
                <button type="submit" className="w-full sm:w-auto py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500">
                    Add Line
                </button>
            </form>
        </div>
    );
};

const PinpointProbeGenerator: React.FC<{
    pinpoint: Pinpoint;
    onUpdateItems: (items: string[]) => void;
}> = ({ pinpoint, onUpdateItems }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [itemList, setItemList] = useState(pinpoint.items.join('\n'));
    const [title, setTitle] = useState(pinpoint.name);
    const [rows, setRows] = useState(10);
    const [cols, setCols] = useState(10);
    const [sheet, setSheet] = useState<string[][]>([]);
    const [isDirty, setIsDirty] = useState(false);
    const printableAreaRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setItemList(pinpoint.items.join('\n'));
        setTitle(pinpoint.name);
        setSheet([]);
        setIsDirty(false);
        setIsOpen(false);
    }, [pinpoint]);

    const handleSaveItems = () => {
        const items = itemList.split('\n').filter(item => item.trim() !== '');
        onUpdateItems(items);
        setIsDirty(false);
    };

    const generateSheet = () => {
        const items = pinpoint.items;
        if (items.length === 0) {
            alert('Please add and save some items for this pinpoint first.');
            return;
        }

        const newSheet: string[][] = [];
        for (let i = 0; i < rows; i++) {
            const row: string[] = [];
            for (let j = 0; j < cols; j++) {
                row.push(items[Math.floor(Math.random() * items.length)]);
            }
            newSheet.push(row);
        }
        setSheet(newSheet);
    };

    const handleDownloadPDF = () => {
        const input = printableAreaRef.current;
        if (!input) {
            console.error("Printable area ref is not set.");
            return;
        }
    
        const { jsPDF } = (window as any).jspdf;
    
        html2canvas(input, {
            scale: 3, // Higher scale for better quality
            backgroundColor: '#ffffff'
        }).then(canvas => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });
    
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const canvasAspectRatio = canvas.width / canvas.height;
    
            const margin = 15; // 15mm margin
            const printableWidth = pdfWidth - (margin * 2);
            const printableHeight = pdfHeight - (margin * 2);
    
            let imgWidth = printableWidth;
            let imgHeight = imgWidth / canvasAspectRatio;
    
            if (imgHeight > printableHeight) {
                imgHeight = printableHeight;
                imgWidth = imgHeight * canvasAspectRatio;
            }
    
            const x = (pdfWidth - imgWidth) / 2;
            const y = margin;
    
            pdf.addImage(imgData, 'PNG', x, y, imgWidth, imgHeight);
            pdf.save(`${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_probe.pdf`);
        });
    };
    

    return (
        <div className="bg-white p-4 rounded-lg shadow-md">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full flex justify-between items-center text-lg font-semibold text-left">
                <span>Probe Sheet Generator</span>
                {isOpen ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                )}
            </button>
            {isOpen && (
                <div className="mt-4 pt-4 border-t">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Settings Column */}
                        <div className="space-y-4">
                            <div>
                                <label htmlFor="itemList" className="block text-sm font-medium text-gray-700">Item List (one per line)</label>
                                <textarea
                                    id="itemList"
                                    rows={8}
                                    value={itemList}
                                    onChange={e => {
                                        setItemList(e.target.value);
                                        setIsDirty(true);
                                    }}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                ></textarea>
                                {isDirty && (
                                   <button onClick={handleSaveItems} className="mt-2 w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
                                        Save Items
                                    </button>
                                )}
                            </div>
                            <div>
                                <label htmlFor="probeTitle" className="block text-sm font-medium text-gray-700">Sheet Title</label>
                                <input type="text" id="probeTitle" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Sight Words Probe" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="probeRows" className="block text-sm font-medium text-gray-700">Rows</label>
                                    <input type="number" id="probeRows" value={rows} onChange={e => setRows(Math.max(1, parseInt(e.target.value)) || 1)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                                </div>
                                <div>
                                    <label htmlFor="probeCols" className="block text-sm font-medium text-gray-700">Columns</label>
                                    <input type="number" id="probeCols" value={cols} onChange={e => setCols(Math.max(1, parseInt(e.target.value)) || 1)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                                </div>
                            </div>
                            <button onClick={generateSheet} disabled={isDirty} className="w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-400 disabled:cursor-not-allowed">
                                {isDirty ? 'Save items list to generate' : 'Generate Sheet'}
                            </button>
                            {sheet.length > 0 && (
                                <button onClick={handleDownloadPDF} className="w-full mt-2 py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                                    Download as PDF
                                </button>
                            )}
                        </div>

                        {/* Preview Column */}
                        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 self-start">
                             <div ref={printableAreaRef} className="bg-white p-6 printable-area">
                                {sheet.length > 0 ? (
                                    <>
                                        <h4 className="text-xl font-bold text-center mb-1">{title}</h4>
                                        <p className="text-center text-sm mb-3">Name: _________________________ Date: _________________________</p>
                                        <div className="grid gap-x-1" style={{ gridTemplateColumns: `repeat(${cols}, 1fr) auto` }}>
                                            {sheet.flatMap((row, rowIndex) => [
                                                ...row.map((item, colIndex) => (
                                                    <div key={`${rowIndex}-${colIndex}`} className="p-1 text-center text-xs md:text-sm border border-gray-300 flex items-center justify-center aspect-square">
                                                        {item}
                                                    </div>
                                                )),
                                                <div key={`count-${rowIndex}`} className="pl-2 text-gray-500 text-[10px] font-mono self-center">
                                                    {(rowIndex + 1) * cols}
                                                </div>
                                            ])}
                                        </div>
                                        <div className="mt-6">
                                            <h5 className="font-semibold text-sm">Notes:</h5>
                                            <div className="h-24 border-2 border-gray-300 border-dashed rounded-md mt-1"></div>
                                        </div>
                                    </>
                                ) : (
                                    <div className="h-full flex items-center justify-center min-h-[200px]">
                                        <p className="text-gray-500 text-center">Configure and generate a sheet to see a preview here.</p>
                                    </div>
                                )}
                             </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};


const AboutView: React.FC = () => (
    <div className="bg-white p-6 rounded-lg shadow-md max-w-4xl mx-auto">
      <h2 className="text-3xl font-bold mb-4 text-indigo-600">About PT Growth Tracker</h2>
      <div className="space-y-6 text-gray-700 prose max-w-none">
        <section>
          <p>
            This application is a tool for educators, therapists, and parents using Precision Teaching methodologies. It provides two core functions: a <strong>Probe Sheet Generator</strong> for creating randomized practice materials and a <strong>Growth Chart Generator</strong> for visualizing progress on a Standard Celeration Chart (SCC).
          </p>
          <p className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <strong>Data Storage:</strong> All data entered into this application is stored locally in your browser's localStorage. This means your data will persist even if you close or refresh the page. There is no backend server, ensuring your data remains private to this browser.
          </p>
        </section>

        <section>
          <h3 className="text-2xl font-semibold mb-3 border-b pb-2">What is Precision Teaching?</h3>
          <p>Precision Teaching (PT) is a system for measuring and analyzing learning. It focuses on tracking frequency (how often a behavior occurs over time) to make timely, data-based decisions about teaching methods. The goal is to build fluency—accuracy plus speed.</p>
          <ul className="list-disc list-inside mt-4 space-y-2">
            <li><strong>Daily Measurement:</strong> Interventions are brief (e.g., 10 minutes) and take place daily, consisting of teaching, testing, and charting.</li>
            <li><strong>Focus on Frequency:</strong> Progress is measured as "movements per minute," not just percentage correct. This is calculated as (count / duration) * 60.</li>
            <li><strong>The Standard Celeration Chart (SCC):</strong> The SCC is the heart of PT. This semi-logarithmic chart shows proportional changes in performance, making it easy to see if a learner's progress is accelerating, decelerating, or staying the same.</li>
            <li><strong>Data-Driven Decisions:</strong> PT has clear rules for when to change an intervention. For example:
              <ul className="list-['-_'] list-inside ml-6 mt-2">
                <li><strong>The Three-Day Rule:</strong> If a learner shows no progress for three consecutive days, the teaching method or task should be changed.</li>
                <li><strong>The Eight-Day Rule:</strong> If the learner is not close to their aim rate after eight days, the aim, task, or teaching method should be altered.</li>
              </ul>
            </li>
          </ul>
        </section>

        <section>
          <h3 className="text-2xl font-semibold mb-3 border-b pb-2">How to Use This App: A Simplified PT Workflow</h3>
          <div className="space-y-4">
            <div>
              <h4 className="font-bold text-lg">Step 1: Add a Learner and a Pinpoint</h4>
              <p>Go to the <strong>Learners & Charts</strong> tab. Add a learner first. Then, for that learner, add a "Pinpoint." A pinpoint is the specific, observable skill you are targeting (e.g., "Reads sight words," "Solves addition facts 0-9," "Spells CVC words").</p>
            </div>
            <div>
              <h4 className="font-bold text-lg">Step 2: Add Items & Create a Probe Sheet</h4>
              <p>Once you've selected a pinpoint, find the collapsible <strong>Probe Sheet Generator</strong> section on the same page. Here, you can add the specific items for your probe (e.g., for a "Reads sight words" pinpoint, you might add words like "the," "a," "is," "of," "and"). A common practice is to use a small set of items, perhaps 3 the student knows and 2 they are learning. Save your item list, set the sheet dimensions (rows/columns), and click "Generate Sheet" to get a printable practice page.</p>
            </div>
            <div>
              <h4 className="font-bold text-lg">Step 3: Teach and Test</h4>
              <p>Teach the skill using your chosen methods. Then, conduct a timed test (the "probe") using the sheet you generated. Probes are typically one minute long. Count the number of correct and incorrect responses the student gives within the time limit.</p>
            </div>
            <div>
              <h4 className="font-bold text-lg">Step 4: Chart the Data</h4>
              <p>After running the probe, use the "Add Data" form—right on the same page—to enter the <code className="text-sm bg-gray-200 p-1 rounded">Date</code>, <code className="text-sm bg-gray-200 p-1 rounded">Corrects</code>, <code className="text-sm bg-gray-200 p-1 rounded">Errors</code>, and <code className="text-sm bg-gray-200 p-1 rounded">Duration</code> (in seconds). The chart will update instantly.</p>
            </div>
            <div>
              <h4 className="font-bold text-lg">Step 5: Analyze and Make Decisions</h4>
              <p>Watch the chart over several days. The goal is to see the "Corrects" line (●) go up (accelerate) and the "Errors" line (x) go down (decelerate). Use the decision rules (like the three-day rule) to guide your teaching. If you make a change to the intervention (e.g., introduce a new reward, change the materials), use the <strong>Add Phase Change Line</strong> feature to mark that day on the chart so you can see its effect.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );


export default App;