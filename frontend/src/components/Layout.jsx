import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  Wrench,
  Receipt,
  UserPlus,
  FileCheck,
  Menu,
  X,
  LogOut,
  Settings,
  Building2,
  Truck,
  MapPin,
  DollarSign,
  UserCog,
  Briefcase,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Package,
  Wallet,
  UsersRound,
  ClipboardList,
  Fuel,
  Route,
  Building,
  CreditCard,
  ReceiptText,
  GraduationCap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Componente para renderizar um item do menu
const MenuItem = ({ item, onClick, location }) => {
  const isActive = location.pathname === item.href;
  return (
    <Link
      to={item.href}
      onClick={onClick}
      data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
      className={`
        group flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all
        ${isActive 
          ? 'bg-slate-700 text-white shadow-md' 
          : 'text-slate-300 hover:bg-slate-700 hover:text-white'
        }
      `}
    >
      <item.icon className={`mr-3 flex-shrink-0 h-4 w-4 ${isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-white'}`} />
      {item.name}
    </Link>
  );
};

// Componente para renderizar uma categoria expansível
const CategoryMenu = ({ category, onClick, openCategories, toggleCategory, filterItemsByRole, location }) => {
  const isOpen = openCategories.includes(category.id);
  const filteredItems = filterItemsByRole(category.items);
  
  if (filteredItems.length === 0) return null;

  return (
    <div className="mb-1">
      <button
        onClick={() => toggleCategory(category.id)}
        className="w-full group flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white transition-all"
      >
        <div className="flex items-center">
          <category.icon className="mr-3 flex-shrink-0 h-5 w-5 text-slate-400 group-hover:text-white" />
          <span>{category.name}</span>
        </div>
        {isOpen ? (
          <ChevronDown className="h-4 w-4 text-slate-400 group-hover:text-white" />
        ) : (
          <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-white" />
        )}
      </button>
      
      {isOpen && (
        <div className="ml-4 mt-1 space-y-1">
          {filteredItems.map((item) => (
            <MenuItem key={item.name} item={item} onClick={onClick} location={location} />
          ))}
        </div>
      )}
    </div>
  );
};

const Layout = ({ children, user, setUser }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openCategories, setOpenCategories] = useState(() => {
    const saved = localStorage.getItem('openMenuCategories');
    return saved ? JSON.parse(saved) : ['clientes', 'frota', 'custeio', 'rh', 'gestao'];
  });
  const location = useLocation();
  const navigate = useNavigate();

  // Salvar estado das categorias no localStorage
  useEffect(() => {
    localStorage.setItem('openMenuCategories', JSON.stringify(openCategories));
  }, [openCategories]);

  const toggleCategory = (categoryId) => {
    setOpenCategories(prev => 
      prev.includes(categoryId) 
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  // Estrutura do menu organizada em categorias
  const menuStructure = {
    // Item fixo no topo
    topItems: [
      { name: 'Dashboard Geral', href: '/', icon: LayoutDashboard, roles: ['admin', 'financeiro', 'supervisor'] }
    ],
    
    // Categorias expansíveis
    categories: [
      {
        id: 'clientes',
        name: 'Clientes',
        icon: Users,
        roles: ['admin', 'vendas'],
        items: [
          { name: 'Lista de Clientes', href: '/clientes', icon: Users, roles: ['admin', 'vendas'] },
          { name: 'Ordens de Serviço', href: '/ordens-servico', icon: ClipboardList, roles: ['admin', 'vendas'] },
          { name: 'Leads', href: '/leads', icon: UserPlus, roles: ['admin', 'vendas'] },
          { name: 'Orçamentos', href: '/orcamentos', icon: FileCheck, roles: ['admin', 'vendas'] },
        ]
      },
      {
        id: 'frota',
        name: 'Frota e Logística',
        icon: Truck,
        roles: ['admin', 'supervisor', 'tecnico'],
        items: [
          { name: 'Veículos', href: '/frota', icon: Truck, roles: ['admin', 'supervisor'] },
          { name: 'Oficinas', href: '/oficinas', icon: Wrench, roles: ['admin', 'supervisor'] },
          { name: 'Multas', href: '/multas', icon: AlertCircle, roles: ['admin', 'supervisor'] },
          { name: 'Jornadas', href: '/jornadas', icon: MapPin, roles: ['tecnico', 'admin', 'supervisor'] },
          { name: 'Viagens', href: '/viagens', icon: Route, roles: ['admin', 'supervisor', 'tecnico'] },
        ]
      },
      {
        id: 'custeio',
        name: 'Custeio, Despesas e Impostos',
        icon: Wallet,
        roles: ['admin', 'financeiro', 'supervisor', 'tecnico'],
        items: [
          { name: 'Abastecimentos', href: '/abastecimentos', icon: Fuel, roles: ['tecnico', 'admin', 'supervisor'] },
          { name: 'Despesas de Viagem', href: '/despesas-viagem', icon: ReceiptText, roles: ['tecnico', 'admin', 'supervisor'] },
          { name: 'Despesas e Impostos', href: '/despesas', icon: Receipt, roles: ['admin', 'financeiro', 'tecnico'] },
          { name: 'Outras Despesas', href: '/outras-despesas', icon: CreditCard, roles: ['admin', 'financeiro'] },
        ]
      },
      {
        id: 'rh',
        name: 'Recursos Humanos',
        icon: UsersRound,
        roles: ['admin', 'rh'],
        items: [
          { name: 'Dashboard RH', href: '/rh/dashboard', icon: LayoutDashboard, roles: ['admin', 'rh'] },
          { name: 'Funcionários', href: '/rh/funcionarios', icon: Users, roles: ['admin', 'rh'] },
          { name: 'Cargos', href: '/rh/cargos', icon: Briefcase, roles: ['admin', 'rh'] },
          { name: 'Treinamentos', href: '/rh/treinamentos', icon: GraduationCap, roles: ['admin', 'rh'] },
        ]
      },
      {
        id: 'gestao',
        name: 'Gestão Administrativa',
        icon: Building,
        roles: ['admin', 'financeiro'],
        items: [
          { name: 'Inventário', href: '/inventario', icon: Package, roles: ['admin'] },
          { name: 'Financeiro', href: '/financeiro', icon: DollarSign, roles: ['admin', 'financeiro'] },
          { name: 'Dashboard Obras', href: '/dashboard-obras', icon: Building2, roles: ['admin'] },
          { name: 'Equipes', href: '/equipes', icon: Users, roles: ['admin'] },
        ]
      }
    ],

    // Items especiais (app técnico)
    bottomItems: [
      { name: 'App Técnico', href: '/tecnico', icon: Wrench, roles: ['tecnico'] }
    ]
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${API}/auth/logout`);
      setUser(null);
      navigate('/login');
      toast.success('Logout realizado com sucesso');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Erro ao fazer logout');
    }
  };

  // Filtrar itens e categorias baseado nas permissões do usuário
  const hasAccessToCategory = (category) => {
    return category.items.some(item => item.roles.includes(user?.role));
  };

  const filterItemsByRole = (items) => {
    return items.filter(item => item.roles.includes(user?.role));
  };

  // Componente para renderizar um item do menu
  const MenuItem = ({ item, onClick }) => {
    const isActive = location.pathname === item.href;
    return (
      <Link
        to={item.href}
        onClick={onClick}
        data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
        className={`
          group flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all
          ${isActive 
            ? 'bg-slate-700 text-white shadow-md' 
            : 'text-slate-300 hover:bg-slate-700 hover:text-white'
          }
        `}
      >
        <item.icon className={`mr-3 flex-shrink-0 h-4 w-4 ${isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-white'}`} />
        {item.name}
      </Link>
    );
  };

  // Componente para renderizar uma categoria expansível
  const CategoryMenu = ({ category, onClick }) => {
    const isOpen = openCategories.includes(category.id);
    const filteredItems = filterItemsByRole(category.items);
    
    if (filteredItems.length === 0) return null;

    return (
      <div className="mb-1">
        <button
          onClick={() => toggleCategory(category.id)}
          className="w-full group flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white transition-all"
        >
          <div className="flex items-center">
            <category.icon className="mr-3 flex-shrink-0 h-5 w-5 text-slate-400 group-hover:text-white" />
            <span>{category.name}</span>
          </div>
          {isOpen ? (
            <ChevronDown className="h-4 w-4 text-slate-400 group-hover:text-white" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-white" />
          )}
        </button>
        
        {isOpen && (
          <div className="ml-4 mt-1 space-y-1">
            {filteredItems.map((item) => (
              <MenuItem key={item.name} item={item} onClick={onClick} />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar Desktop */}
      <div className="hidden md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col">
        <div className="flex flex-col flex-grow bg-gradient-to-b from-slate-800 to-slate-900 pt-5 pb-4 overflow-y-auto shadow-xl">
          <div className="flex items-center flex-shrink-0 px-6 mb-8">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center shadow-lg">
                <Wrench className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">GasTech</h1>
                <p className="text-xs text-slate-400">ERP + FSM</p>
              </div>
            </div>
          </div>
          <nav className="flex-1 px-3 space-y-1">
            {/* Top Items (Dashboard Geral) */}
            {filterItemsByRole(menuStructure.topItems).map((item) => (
              <MenuItem key={item.name} item={item} />
            ))}
            
            {/* Separador */}
            {filterItemsByRole(menuStructure.topItems).length > 0 && (
              <div className="my-3 border-t border-slate-700"></div>
            )}

            {/* Categorias Expansíveis */}
            {menuStructure.categories.map((category) => 
              hasAccessToCategory(category) && (
                <CategoryMenu key={category.id} category={category} />
              )
            )}

            {/* Separador */}
            {filterItemsByRole(menuStructure.bottomItems).length > 0 && (
              <div className="my-3 border-t border-slate-700"></div>
            )}

            {/* Bottom Items (App Técnico) */}
            {filterItemsByRole(menuStructure.bottomItems).map((item) => (
              <MenuItem key={item.name} item={item} />
            ))}
          </nav>
        </div>
      </div>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 flex z-40 md:hidden">
          <div className="fixed inset-0 bg-slate-900 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-gradient-to-b from-slate-800 to-slate-900">
            <div className="absolute top-0 right-0 -mr-12 pt-2">
              <button
                onClick={() => setSidebarOpen(false)}
                className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
              >
                <X className="h-6 w-6 text-white" />
              </button>
            </div>
            <div className="flex-1 h-0 pt-5 pb-4 overflow-y-auto">
              <div className="flex items-center flex-shrink-0 px-6 mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                    <Wrench className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-white">GasTech</h1>
                    <p className="text-xs text-slate-400">ERP + FSM</p>
                  </div>
                </div>
              </div>
              <nav className="px-3 space-y-1">
                {/* Top Items (Dashboard Geral) */}
                {filterItemsByRole(menuStructure.topItems).map((item) => (
                  <MenuItem key={item.name} item={item} onClick={() => setSidebarOpen(false)} />
                ))}
                
                {/* Separador */}
                {filterItemsByRole(menuStructure.topItems).length > 0 && (
                  <div className="my-3 border-t border-slate-700"></div>
                )}

                {/* Categorias Expansíveis */}
                {menuStructure.categories.map((category) => 
                  hasAccessToCategory(category) && (
                    <CategoryMenu key={category.id} category={category} onClick={() => setSidebarOpen(false)} />
                  )
                )}

                {/* Separador */}
                {filterItemsByRole(menuStructure.bottomItems).length > 0 && (
                  <div className="my-3 border-t border-slate-700"></div>
                )}

                {/* Bottom Items (App Técnico) */}
                {filterItemsByRole(menuStructure.bottomItems).map((item) => (
                  <MenuItem key={item.name} item={item} onClick={() => setSidebarOpen(false)} />
                ))}
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="md:pl-64 flex flex-col flex-1">
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex-shrink-0 flex h-16 bg-white shadow-sm">
          <button
            onClick={() => setSidebarOpen(true)}
            className="px-4 text-slate-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500 md:hidden"
          >
            <Menu className="h-6 w-6" />
          </button>
          
          <div className="flex-1 px-4 flex justify-between items-center">
            <div className="flex-1" />
            
            <div className="ml-4 flex items-center md:ml-6 space-x-4">
              <div className="hidden md:block text-right">
                <p className="text-sm font-medium text-slate-900" data-testid="user-name">{user?.name}</p>
                <p className="text-xs text-slate-500 capitalize">{user?.role}</p>
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar>
                      <AvatarImage src={user?.picture} alt={user?.name} />
                      <AvatarFallback className="bg-blue-500 text-white">
                        {user?.name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end">
                  <DropdownMenuLabel>
                    <div>
                      <p className="text-sm font-medium">{user?.name}</p>
                      <p className="text-xs text-slate-500">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} data-testid="logout-button">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sair</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        <main className="flex-1">
          <div className="py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
