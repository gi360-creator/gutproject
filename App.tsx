
import React, { useState, useCallback, useMemo, useRef } from 'react';
import { generateGutReport, FinalReport } from './services/geminiService';
import MicrobeIcon from './components/icons/MicrobeIcon';
import ReportIcon from './components/icons/ReportIcon';
import SparklesIcon from './components/icons/SparklesIcon';
import DownloadIcon from './components/icons/DownloadIcon';
import AddIcon from './components/icons/AddIcon';
import AvoidIcon from './components/icons/AvoidIcon';
import SupportiveIcon from './components/icons/SupportiveIcon';
import TextAreaInput from './components/TextAreaInput';
import ReportSection from './components/ReportSection';
import LoginPage from './components/LoginPage';
import ProfileDropdown from './components/ProfileDropdown';

// ##################################################################################
// HELPER & REPORT COMPONENTS
// ##################################################################################

const getSeverityStyles = (severity: string) => {
    switch (severity.toLowerCase()) {
        case 'critical': return 'bg-red-100 text-red-800 border border-red-200';
        case 'important': return 'bg-orange-100 text-orange-800 border border-orange-200';
        case 'monitor': return 'bg-yellow-100 text-yellow-800 border border-yellow-200';
        case 'balanced': return 'bg-green-100 text-green-800 border border-green-200';
        default: return 'bg-gray-100 text-gray-800 border border-gray-200';
    }
};

const getScoreColor = (level: string) => {
    switch (level) {
        case 'At Risk': return 'bg-red-500';
        case 'Needs Work': return 'bg-yellow-500';
        case 'Good': return 'bg-green-500';
        default: return 'bg-gray-400';
    }
};

const GuidanceIcon: React.FC<{ type: 'Add' | 'Avoid' | 'Supportive' }> = ({ type }) => {
    switch (type) {
        case 'Add': return <AddIcon className="h-6 w-6 text-green-600" />;
        case 'Avoid': return <AvoidIcon className="h-6 w-6 text-red-600" />;
        case 'Supportive': return <SupportiveIcon className="h-6 w-6 text-sky-600" />;
        default: return null;
    }
};

// ##################################################################################
// MAIN APP COMPONENT
// ##################################################################################

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [reportFile, setReportFile] = useState<File | null>(null);
  const [symptoms, setSymptoms] = useState<string>('');
  
  const [generatedReport, setGeneratedReport] = useState<FinalReport | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const reportContainerRef = useRef<HTMLDivElement>(null);

  const isFormValid = useMemo(() => reportFile !== null, [reportFile]);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
  };
  
  const handleLogout = () => {
    setIsAuthenticated(false);
    // Reset state on logout
    setReportFile(null);
    setSymptoms('');
    setGeneratedReport(null);
    setError(null);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      setReportFile(event.target.files[0]);
    } else {
      setReportFile(null);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = error => reject(error);
    });
  };

  const handleGenerateReport = useCallback(async () => {
    if (!isFormValid || !reportFile) return;

    setIsLoading(true);
    setError(null);
    setGeneratedReport(null);

    try {
      const base64Data = await fileToBase64(reportFile);
      const fileParts = [{
        inlineData: {
          mimeType: reportFile.type,
          data: base64Data,
        },
      }];
      
      const report = await generateGutReport(fileParts, symptoms);
      setGeneratedReport(report);
    } catch (e) {
      console.error(e);
      setError('Failed to generate the report. Please check the uploaded file and try again.');
    } finally {
      setIsLoading(false);
    }
  }, [reportFile, symptoms, isFormValid]);

  const handleDownloadPdf = useCallback(async () => {
    const reportElement = reportContainerRef.current;
    if (!reportElement) return;

    setIsDownloadingPdf(true);
    setError(null);

    // 1. Create a clone of the report element to render off-screen, isolating it from the page's complex layout.
    const clone = reportElement.cloneNode(true) as HTMLElement;

    // 2. Create an off-screen container for the clone.
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.left = '-9999px'; // Position it off-screen
    container.style.top = '0px';
    container.style.width = `${reportElement.offsetWidth}px`; // Match original width to preserve layout
    container.style.backgroundColor = 'white';

    // Append clone to container, and container to body.
    container.appendChild(clone);
    document.body.appendChild(container);

    // Allow DOM to update before capturing.
    await new Promise(resolve => setTimeout(resolve, 100));

    try {
        const { jsPDF } = (window as any).jspdf;
        // 3. Run html2canvas on the ISOLATED CLONE for an accurate capture.
        // By removing explicit width/height, we allow html2canvas to determine the element's full rendered size automatically.
        // This is more reliable for complex layouts and prevents content from being cut off.
        const canvas = await (window as any).html2canvas(clone, {
            scale: 2, // Higher scale for better quality
            backgroundColor: '#ffffff',
            useCORS: true,
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'a4',
            compress: true, // Enable compression for smaller file size
        });

        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;

        // Calculate the height of the image in the PDF's coordinate system
        const ratio = canvasWidth / pdfWidth;
        const imgHeightInPdf = canvasHeight / ratio;
        
        let heightLeft = imgHeightInPdf;
        let position = 0;
        
        // Add the first page
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeightInPdf, undefined, 'FAST');
        heightLeft -= pdfHeight;

        // Add subsequent pages if the content is taller than one page
        while (heightLeft > 0) {
            position -= pdfHeight; // Shift the image up to show the next part
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeightInPdf, undefined, 'FAST');
            heightLeft -= pdfHeight;
        }

        pdf.save('Gut-Intelligence-360-Report.pdf');
    } catch (e) {
        console.error("Failed to generate PDF", e);
        setError("Could not generate PDF. Please try again.");
    } finally {
        // 4. Clean up: remove the off-screen element from the DOM
        document.body.removeChild(container);
        setIsDownloadingPdf(false);
    }
  }, []);
  
  const renderReportContent = (report: FinalReport) => (
    <div className="space-y-8 bg-white p-4 sm:p-6 md:p-8 rounded-xl shadow-lg border border-gray-200 text-gray-800 font-sans">
      {/* Page 1: Cover Page */}
      <div className="border-b-2 border-gray-100 pb-6">
        <div className="bg-indigo-900 text-white p-4 rounded-t-lg">
          <h1 className="text-3xl font-bold">Gut Intelligence 360™ Report</h1>
        </div>
        <div className="p-4 space-y-4 border-x border-gray-200">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <div><p className="font-bold text-gray-500">Patient:</p><p>{report.coverPage.patientName}</p></div>
                <div><p className="font-bold text-gray-500">Age:</p><p>{report.coverPage.age}</p></div>
                <div><p className="font-bold text-gray-500">Gender:</p><p>{report.coverPage.gender}</p></div>
                <div><p className="font-bold text-gray-500">Report ID:</p><p>{report.coverPage.reportId}</p></div>
                <div><p className="font-bold text-gray-500">Test Date:</p><p>{report.coverPage.testDate}</p></div>
                <div><p className="font-bold text-gray-500">Sample ID:</p><p>{report.coverPage.sampleId}</p></div>
            </div>
            <div className="text-xs text-gray-500 space-y-2 pt-4 border-t mt-4">
                <p><span className="font-semibold text-gray-600">Powered by:</span> MicrobioTx Health Pvt. Ltd. × The Proven Code</p>
                <p><span className="font-semibold text-gray-600">Validated by:</span> AIIMS & NISER, under ICMR-approved study</p>
                <p><span className="font-semibold text-gray-600">Regulatory Approval:</span> {report.coverPage.licenseNote}</p>
                <p className="italic pt-2">Disclaimer: {report.coverPage.disclaimer}</p>
            </div>
        </div>
        <div className="bg-blue-800 text-white text-xs p-3 rounded-b-lg text-center">
            {report.coverPage.footer}
        </div>
      </div>
      
      {/* Page 2: About this Report */}
      <ReportSection title="About This Report">
        <p className="mb-4 text-lg italic text-gray-600">"{report.aboutReport.keyText}"</p>
        <div className="flex items-center justify-center space-x-2 md:space-x-4 text-center text-sm font-semibold my-6 p-4 bg-gray-50 rounded-lg border">
            <span>Sample</span><span className="text-sky-500">&rarr;</span>
            <span>Sequencing</span><span className="text-sky-500">&rarr;</span>
            <span>AI Mapping</span><span className="text-sky-500">&rarr;</span>
            <span>Insight</span><span className="text-sky-500">&rarr;</span>
            <span>Personal Plan</span>
        </div>
        <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h4 className="font-bold text-yellow-800">Validation</h4>
                <p className="text-yellow-900">{report.aboutReport.validationText}</p>
            </div>
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h4 className="font-bold text-yellow-800">Regulatory License</h4>
                <p className="text-yellow-900">{report.aboutReport.regulatoryText}</p>
            </div>
        </div>
      </ReportSection>

      {/* Pages 3-4: Microbial Summary */}
      <ReportSection title="Microbial Summary">
        <div className="mb-4 flex flex-wrap gap-2 text-xs items-center">
            <span className="font-bold mr-2 text-gray-700">Color Key:</span>
            <span className="px-2 py-1 rounded-full font-semibold bg-red-100 text-red-800 border border-red-200">Critical</span>
            <span className="px-2 py-1 rounded-full font-semibold bg-orange-100 text-orange-800 border border-orange-200">Important</span>
            <span className="px-2 py-1 rounded-full font-semibold bg-yellow-100 text-yellow-800 border border-yellow-200">Monitor</span>
            <span className="px-2 py-1 rounded-full font-semibold bg-green-100 text-green-800 border border-green-200">Balanced</span>
        </div>
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm table-auto">
                <thead className="bg-gray-100 text-gray-700">
                    <tr>
                        <th className="p-3 font-semibold">Microbe</th>
                        <th className="p-3 font-semibold">Status</th>
                        <th className="p-3 font-semibold">Role</th>
                        <th className="p-3 font-semibold">Interpretation</th>
                    </tr>
                </thead>
                <tbody>
                    {report.microbialSummary.map((item, i) => (
                        <tr key={i} className="border-b break-inside-avoid text-gray-700 even:bg-gray-50/50">
                            <td className="p-3 font-medium text-gray-800">{item.microbe}</td>
                            <td className="p-3">
                                <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${getSeverityStyles(item.severity)}`}>
                                    {item.status}
                                </span>
                            </td>
                            <td className="p-3">{item.role}</td>
                            <td className="p-3">{item.interpretation}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
      </ReportSection>

      {/* Pages 5-6: Body Function Dashboard */}
      <ReportSection title="Body Function Dashboard">
        <div className="space-y-4">
            {report.bodyFunctionDashboard.scores.map(item => (
                <div key={item.name}>
                    <div className="flex justify-between items-center mb-1 text-sm">
                        <span className="font-bold text-gray-800">{item.name}</span>
                        <span className={`font-semibold ${item.level === 'At Risk' ? 'text-red-600' : item.level === 'Needs Work' ? 'text-yellow-600' : 'text-green-600'}`}>{item.level}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-4">
                        <div className={`${getScoreColor(item.level)} h-4 rounded-full`} style={{ width: `${item.score}%` }}></div>
                    </div>
                </div>
            ))}
        </div>
        <p className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-900 italic">
          {report.bodyFunctionDashboard.narrative}
        </p>
      </ReportSection>
      
      {/* Pages 7-8: Functional Pathways */}
      <ReportSection title="Functional Pathways">
        <div className="space-y-4">
            {report.functionalPathways.pathways.map((item, i) => (
                <div key={i} className="p-3 bg-gray-50 rounded-lg border">
                    <div className="grid md:grid-cols-3 gap-4 items-center">
                        <div>
                            <p className="font-bold text-gray-800">{item.pathway}</p>
                            <p className="text-xs text-gray-600">{item.functionInBody}</p>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                             <div className="h-2.5 rounded-full" style={{ width: `${item.score * 10}%`, backgroundColor: item.color.toLowerCase() }}></div>
                        </div>
                        <div>
                            <p className="text-xs font-semibold text-gray-700">Example Microbes:</p>
                            <p className="text-xs text-gray-600">{item.exampleMicrobes}</p>
                        </div>
                    </div>
                </div>
            ))}
        </div>
        <p className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-900 italic">
          {report.functionalPathways.narrative}
        </p>
      </ReportSection>

      {/* Pages 9-10: Symptom & Root-Cause Mapping */}
      <ReportSection title="Symptom & Root-Cause Mapping">
         <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="bg-gray-100 text-gray-700">
                    <tr>
                        <th className="p-3 font-semibold">Reported Symptom</th>
                        <th className="p-3 font-semibold">Likely Gut Driver</th>
                        <th className="p-3 font-semibold">Functional Insight</th>
                    </tr>
                </thead>
                <tbody>
                    {report.symptomRootCause.mappings.map((item, i) => (
                        <tr key={i} className="border-b break-inside-avoid text-gray-700 even:bg-gray-50/50">
                            <td className="p-3 font-medium text-gray-800">{item.reportedSymptom}</td>
                            <td className="p-3">{item.likelyGutDriver}</td>
                            <td className="p-3">{item.functionalInsight}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
        <p className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-900 italic">
          {report.symptomRootCause.summaryParagraph}
        </p>
      </ReportSection>

      {/* Pages 11-13: Dietary & Lifestyle Guidance */}
      <ReportSection title="Dietary & Lifestyle Guidance">
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="bg-gray-100 text-gray-700">
                    <tr>
                        <th className="p-3 font-bold w-8"></th>
                        <th className="p-3 font-semibold">Goal</th>
                        <th className="p-3 font-semibold">Action</th>
                        <th className="p-3 font-semibold">Examples</th>
                    </tr>
                </thead>
                <tbody>
                    {report.dietaryLifestyleGuidance.guidanceTable.map((item, i) => (
                        <tr key={i} className="border-b break-inside-avoid text-gray-700 even:bg-gray-50/50">
                            <td className="p-3 text-center"><GuidanceIcon type={item.icon} /></td>
                            <td className="p-3 font-medium text-gray-800">{item.goal}</td>
                            <td className="p-3">{item.action}</td>
                            <td className="p-3">{item.examples}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
        <div className="mt-6 p-4 bg-sky-50 border border-sky-200 rounded-lg">
            <h4 className="font-bold text-sky-800">Lifestyle Tips</h4>
            <p className="text-sm text-sky-900">{report.dietaryLifestyleGuidance.lifestyleTips}</p>
        </div>
      </ReportSection>

      {/* Pages 14-16: 3-Phase Action Plan */}
      <ReportSection title="3-Phase Action Plan">
        <div className="relative pl-8 py-4">
            {/* Timeline */}
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-300"></div>
            {report.threePhasePlan.phases.map((item, i) => (
                <div key={i} className="mb-8 relative break-inside-avoid">
                    <div className={`absolute -left-[28.5px] top-1 w-4 h-4 rounded-full ring-4 ring-white ${i===0 ? 'bg-red-500' : i===1 ? 'bg-yellow-500' : 'bg-green-500'}`}></div>
                    <p className="text-xs text-gray-500 font-semibold tracking-wider uppercase">{item.duration}</p>
                    <h4 className="font-bold text-lg text-gray-800">{item.phase}</h4>
                    <p className="text-sm"><span className="font-semibold text-gray-700">Focus: </span>{item.focus}</p>
                    <p className="text-sm"><span className="font-semibold text-gray-700">Key Actions: </span>{item.keyActions}</p>
                </div>
            ))}
        </div>
      </ReportSection>

      {/* Page 17: Risk Outlook */}
      <ReportSection title="Risk Outlook">
         <div className="space-y-4">
            {report.riskOutlook.risks.map(item => (
                <div key={item.name}>
                    <p className="font-bold text-sm mb-1 text-gray-800">{item.name}</p>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div className="bg-purple-600 h-2.5 rounded-full" style={{ width: `${item.score}%` }}></div>
                    </div>
                </div>
            ))}
        </div>
        <p className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-900 italic">
          {report.riskOutlook.narrative}
        </p>
      </ReportSection>

      {/* Page 18: Clinical Validation & References */}
      <ReportSection title="Clinical Validation & References">
          <div className="space-y-4 text-sm">
            <p>{report.clinicalValidation.validationStatement}</p>
            <p>{report.clinicalValidation.technologyStatement}</p>
            <div>
              <h4 className="font-bold text-gray-800 mt-4">References:</h4>
              <ul className="list-disc list-inside text-xs text-gray-600 space-y-1">
                {report.clinicalValidation.references.map((ref, i) => <li key={i}>{ref}</li>)}
              </ul>
            </div>
          </div>
      </ReportSection>
      
      {/* Pages 19-20: Disclaimer & Contact */}
      <div className="text-xs text-gray-500 space-y-2 pt-6 border-t mt-6">
        {report.disclaimerAndContact.textBlocks.map((text, i) => <p key={i} className='italic'>{text}</p>)}
        <p className="font-bold not-italic pt-4 text-center text-gray-600">© {new Date().getFullYear()} The Proven Code × MicrobioTx Health Pvt. Ltd.</p>
      </div>
    </div>
  );

  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
            <div className="flex items-center justify-center gap-3">
              <MicrobeIcon className="h-8 w-8 text-sky-500" />
              <h1 className="text-2xl font-bold text-gray-900">Gut Intelligence Report</h1>
            </div>
            <ProfileDropdown userEmail="info@actionlabs.ai" onLogout={handleLogout} />
        </div>
      </header>
      
      <div className="container mx-auto px-4 py-8">
        
        <div className="text-center mb-10">
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            Upload your lab report PDF and list any symptoms to generate a personalized microbiome analysis using our advanced AI engine.
          </p>
        </div>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          
          <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200 flex flex-col gap-6 sticky top-24">
            <h2 className="text-2xl font-semibold text-gray-900">1. Upload Lab Report</h2>
            
            <div>
              <label 
                htmlFor="file-upload" 
                className="relative cursor-pointer bg-white rounded-md font-medium text-sky-600 hover:text-sky-500"
              >
                <div className="w-full flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-sky-400 transition-colors duration-200">
                  <div className="space-y-1 text-center">
                    <svg className="mx-auto h-12 w-12 text-gray-400" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><line x1="10" y1="9" x2="8" y2="9"></line></svg>
                    <div className="flex text-sm text-gray-600 justify-center">
                      <span className="text-sky-600 hover:text-sky-700 font-semibold">Upload a PDF file</span>
                      <input id="file-upload" name="file-upload" type="file" className="sr-only" accept="application/pdf" onChange={handleFileChange} />
                    </div>
                    <p className="text-xs text-gray-500">PDF only</p>
                  </div>
                </div>
              </label>

              {reportFile && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium text-gray-700">Selected file:</h3>
                  <div className="mt-2 border border-gray-200 rounded-md p-3 flex items-center justify-between text-sm bg-gray-50">
                    <div className="w-0 flex-1 flex items-center">
                       <svg className="flex-shrink-0 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M4 2a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6.414A2 2 0 0017.414 5L13 1.586A2 2 0 0011.586 1H4zm3 9a1 1 0 00-1 1v1a1 1 0 102 0v-1a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      <span className="ml-2 flex-1 w-0 truncate text-gray-800">{reportFile.name}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">2. Add Symptoms</h2>
              <TextAreaInput
                id="symptoms"
                label="List Patient Symptoms (Optional)"
                placeholder="e.g., Bloating, Constipation, Brain Fog..."
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                rows={4}
              />
            </div>

            <button
              onClick={handleGenerateReport}
              disabled={!isFormValid || isLoading}
              className="flex items-center justify-center w-full px-6 py-3 mt-auto text-lg font-semibold text-white bg-sky-600 rounded-lg shadow-md hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Generating Report...
                </>
              ) : (
                <>
                  <SparklesIcon className="h-6 w-6 mr-2" />
                  Generate Report
                </>
              )}
            </button>
          </div>

          <div className="bg-transparent">
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-4" role="alert">
                <strong className="font-bold">Error: </strong>
                <span className="block sm:inline">{error}</span>
              </div>
            )}
            
            {!isLoading && !generatedReport && !error && (
              <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 p-8 border-2 border-dashed border-gray-300 rounded-lg">
                <ReportIcon className="h-16 w-16 mb-4 text-gray-400" />
                <p className="text-lg font-medium">Your personalized gut health report will appear here.</p>
                <p className="mt-1">Upload a lab report, add symptoms, and click "Generate Report" to begin.</p>
              </div>
            )}

            {isLoading && (
              <div className="flex flex-col items-center justify-center h-full text-center text-gray-600 p-8">
                <svg className="animate-spin h-12 w-12 text-sky-500 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <p className="text-lg font-medium">Analyzing your report...</p>
                <p className="mt-1 text-sm">This may take a moment. The AI is crafting your personalized report.</p>
              </div>
            )}
            
            {generatedReport && (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-2xl font-bold text-gray-900">Your Personalized Report</h2>
                  <button
                    onClick={handleDownloadPdf}
                    disabled={isDownloadingPdf}
                    className="flex items-center justify-center px-4 py-2 text-base font-semibold text-white bg-green-600 rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300"
                  >
                    {isDownloadingPdf ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Downloading...
                      </>
                    ) : (
                      <>
                        <DownloadIcon className="h-5 w-5 mr-2" />
                        Download PDF
                      </>
                    )}
                  </button>
                </div>
                <div ref={reportContainerRef}>
                  {renderReportContent(generatedReport)}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
