const fs=require("fs"),path=require('path');const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const code=['model.js','art.js','ui.js','panels.js','planner.js','events.js'].map(read).join('\n');
if(process.argv.includes('--icons')){
 const lib=require('lucide'),icons={};
 for(const key of "MapPin Building2 SquareParking Sun BatteryCharging ChartNoAxesCombined Wallet Cards PanelsTopLeft SunMedium Map Layers ZoomIn ZoomOut Navigation LocateFixed Plus Minus ChevronDown ChevronUp ChevronRight ChevronLeft ArrowUpRight ArrowRight Settings2 SlidersHorizontal CloudSun Cloud Cloudy Zap Route Clock3 CalendarDays PlugZap Landmark FileDown FileText Download Redo2 RotateCcw Menu X Check CircleCheck CircleHelp CircleAlert CircleGauge Info Ellipsis Save History Bookmark BookmarkPlus FolderOpen Upload Printer ClipboardList Database BookOpen Gauge Trees CarFront Car Taxi WalletCards Banknote Coins ChartColumn ChartLine ArrowDownRight TrendingUp LayoutGrid ScanLine Maximize2 MoveRight ArrowLeft ArrowRightLeft RefreshCw MapPinned Settings PanelTop SquareDashed MousePointer2 DatabaseZap ChartSpline Wrench PanelRightOpen HardDrive ArrowDown Layers3 BatteryFull CircleDollarSign Share2 TriangleAlert ExternalLink Undo2 Equal FileSpreadsheet Trash2 Calculator Sparkles Lightbulb".split(' ')){
   if(lib[key])icons[key]=lib[key].map(([tag,obj])=>'<'+tag+' '+Object.entries(obj).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')
 }
 fs.writeFileSync(path.join(__dirname,'icons.json'),JSON.stringify(icons))
 fs.writeFileSync(path.join(__dirname,'Lucide-LICENSE.txt'),fs.readFileSync(path.resolve(require.resolve('lucide'),'../../../LICENSE')))
}
const html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>光序 · 鄂尔多斯光储充规划台</title><style>'+read('ui.css')+'</style></head><body><div id="app"></div><div id="overlay"></div><div id="toast" role="status"></div><script>/*'+read('Lucide-LICENSE.txt')+'*/\nconst icons='+read('icons.json')+';\n'+code+'\n</script></body></html>';
fs.writeFileSync(path.join(__dirname,'..','光序 · 光储充规划台.html'),html)

