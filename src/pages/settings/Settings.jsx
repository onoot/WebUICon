import React, { useState, useEffect, useCallback } from 'react';
import { useNotification, useStorage } from '../../contex/index';
import { 
  fetchSettings,
  updateSettings as updateSettingsAPI,
  resetSettings,
  fetchFileSystem
} from '../../http/dashboard';
import PathSelectorDialog from '../../ui/Modals/PathSelectorDialog'
import {changePAssword, changeLogin} from '../../http/auth_user';
import {
  Chip,
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Grid,
  Card,
  CardContent,
  CardActions,
  Divider,
  Switch,
  FormControlLabel,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  InputAdornment,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Tabs,
  Tab,
  ListItemButton,
  Collapse,
  ToggleButtonGroup,
  ToggleButton,
} from '@mui/material';
import {
   InsertDriveFile,
  CheckCircle,
  Save as SaveIcon,
  Refresh as RefreshIcon,
  Restore as RestoreIcon,
  Folder as FolderIcon,
  Schedule as ScheduleIcon,
  Security as SecurityIcon,
  Notifications as NotificationsIcon,
  Settings as SettingsIcon,
  Lock as LockIcon,
  AccountCircle as AccountIcon,
  Error as ErrorIcon,
  CheckCircle as CheckCircleIcon,
  Visibility,
  VisibilityOff,
  Check as CheckIcon,
  Edit as EditIcon,
  Cancel as CancelIcon,
  ExpandMore,
  ChevronRight,
  ArrowBack,
  AccessTime as TimeIcon,
  Storage as StorageIcon,
  HourglassEmpty as HourglassIcon,
  SdStorage as SdStorageIcon,
} from '@mui/icons-material';

const Settings = () => {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [passwordDialog, setPasswordDialog] = useState({
    open: false,
    old: '',
    pass: '',
    confirm_pass: '',
    showOld: false,
    showPass: false,
    showConfirmPass: false,
  });
  
  const [loginData, setLoginData] = useState({
    old: '',
    email: '',
    pass: '',
    showPass: false,
    showSaveButton: false,
    isSaving: false,
  });
  
  const [resetDialog, setResetDialog] = useState({
    open: false,
    category: null,
  });

  const [pathSelectorDialog, setPathSelectorDialog] = useState({
    open: false,
    settingKey: '',
    currentPath: '',
    fileTree: [],
    expandedDirs: new Set(),
    selectedPath: '',
    currentRoot: null,
    parentPath: null,
    platform: null,
    isRoot: false,
    loading: false
  });

  const [displayValues, setDisplayValues] = useState({});
  
  const { showNotification } = useNotification();
  const { user, setUser } = useStorage();

  const loadSettings = useCallback (async () => {
    setLoading(true);
    try {
      const data = await fetchSettings();
      
      const grouped = {};
      const initialDisplayValues = {};
      
      data.forEach(setting => {
        if (!grouped[setting.category]) {
          grouped[setting.category] = [];
        }
        grouped[setting.category].push(setting);
        
        if (setting.unit === 'seconds') {
          initialDisplayValues[setting.key] = secondsToHMS(setting.value);
        } else if (setting.unit === 'bytes') {
          initialDisplayValues[setting.key] = bytesToReadable(setting.value);
        }
      });
      
      setLoginData(currentLoginData => ({
        ...currentLoginData, 
        email: user?.email || ''
      }));
      
      setSettings(grouped);
      setDisplayValues(initialDisplayValues);
      setError('');
    } catch (err) {
      setError('Не удалось загрузить настройки');
      console.error('Ошибка загрузки настроек:', err);
    } finally {
      setLoading(false);
    }
  })

  useEffect(() => {
    loadSettings();
  }, []);

  const secondsToHMS = (seconds) => {
    if (!seconds || isNaN(seconds)) return '00:00:00';
    
    const secNum = parseInt(seconds, 10);
    const hours = Math.floor(secNum / 3600);
    const minutes = Math.floor((secNum - (hours * 3600)) / 60);
    const secs = secNum - (hours * 3600) - (minutes * 60);
    
    return [
      hours.toString().padStart(2, '0'),
      minutes.toString().padStart(2, '0'),
      secs.toString().padStart(2, '0')
    ].join(':');
  };

  const hmsToSeconds = (hms) => {
    if (!hms) return 0;
    
    const parts = hms.split(':');
    if (parts.length !== 3) return 0;
    
    const hours = parseInt(parts[0]) || 0;
    const minutes = parseInt(parts[1]) || 0;
    const seconds = parseInt(parts[2]) || 0;
    
    return (hours * 3600) + (minutes * 60) + seconds;
  };

  const bytesToReadable = (bytes, unit = 'auto') => {
    if (!bytes || isNaN(bytes)) return '0 Б';
    
    const numBytes = parseInt(bytes, 10);
    
    if (unit !== 'auto') {
      switch (unit.toLowerCase()) {
        case 'кб':
        case 'kb':
          return `${(numBytes / 1024).toFixed(2)} КБ`;
        case 'мб':
        case 'mb':
          return `${(numBytes / (1024 * 1024)).toFixed(2)} МБ`;
        case 'гб':
        case 'gb':
          return `${(numBytes / (1024 * 1024 * 1024)).toFixed(2)} ГБ`;
        default:
          return `${numBytes} Б`;
      }
    }
    
    if (numBytes >= 1073741824) {
      return `${(numBytes / (1024 * 1024 * 1024)).toFixed(2)} ГБ`;
    } else if (numBytes >= 1048576) {
      return `${(numBytes / (1024 * 1024)).toFixed(2)} МБ`;
    } else if (numBytes >= 1024) {
      return `${(numBytes / 1024).toFixed(2)} КБ`;
    }
    return `${numBytes} Б`;
  };

  const readableToBytes = (readable) => {
    if (!readable) return 0;
    
    const match = readable.match(/^([\d.]+)\s*([А-ЯA-Z]+)$/i);
    if (!match) return parseInt(readable) || 0;
    
    const value = parseFloat(match[1]);
    const unit = match[2].toLowerCase();
    
    switch (unit) {
      case 'гб':
      case 'gb':
        return Math.round(value * 1024 * 1024 * 1024);
      case 'мб':
      case 'mb':
        return Math.round(value * 1024 * 1024);
      case 'кб':
      case 'kb':
        return Math.round(value * 1024);
      case 'б':
      case 'b':
        return Math.round(value);
      default:
        return Math.round(value);
    }
  };

  const handleSettingChange = (key, value) => {
    const newSettings = { ...settings };
    Object.keys(newSettings).forEach(category => {
      newSettings[category] = newSettings[category].map(setting => {
        if (setting.key === key) {
          return { ...setting, value };
        }
        return setting;
      });
    });
    setSettings(newSettings);
  };

  const handleTimeChange = (key, hmsValue) => {
    setDisplayValues(prev => ({
      ...prev,
      [key]: hmsValue
    }));
    
    const seconds = hmsToSeconds(hmsValue);
    handleSettingChange(key, seconds);
  };

  const handleSizeChange = (key, readableValue, unit) => {
    const displayValue = bytesToReadable(readableToBytes(readableValue), unit);
    setDisplayValues(prev => ({
      ...prev,
      [key]: displayValue
    }));
    
    const bytes = readableToBytes(readableValue);
    handleSettingChange(key, bytes);
  };

  const handleSave = async () => {
    setSaving(true);
    setSuccess('');
    
    try {
      const updates = {};
      Object.values(settings).flat().forEach(setting => {
        if (setting.unit === 'seconds' && displayValues[setting.key]) {
          updates[setting.key] = hmsToSeconds(displayValues[setting.key]);
        } else if (setting.unit === 'bytes' && displayValues[setting.key]) {
          updates[setting.key] = readableToBytes(displayValues[setting.key]);
        } else {
          updates[setting.key] = setting.value;
        }
      });
      
      await updateSettingsAPI(updates);
      setSuccess('Настройки успешно сохранены');
      showNotification('success', 'Настройки успешно сохранены');
    } catch (err) {
      setError('Не удалось сохранить настройки');
      showNotification('error', 'Не удалось сохранить настройки');
      console.error('Ошибка сохранения настроек:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    try {
      await resetSettings(resetDialog.category ? { category: resetDialog.category } : {});
      const mess = `${resetDialog.category || 'все'}`;
      setSuccess(`Настройки ${mess} сброшены`);
      showNotification('success', `Настройки ${mess} сброшены`);
      loadSettings();
      setResetDialog({ open: false, category: null });
    } catch (err) {
      setError('Не удалось сбросить настройки');
      showNotification('error', 'Не удалось сбросить настройки');
    }
  };

  const handlePasswordChange = async () => {
    try {
      if (passwordDialog.pass !== passwordDialog.confirm_pass) {
        showNotification('error', 'Новые пароли не совпадают');
        return;
      }
      
      if (!passwordDialog.old || !passwordDialog.pass) {
        showNotification('error', 'Заполните все поля');
        return;
      }
      
      if (passwordDialog.pass.length < 8) {
        showNotification('error', 'Новый пароль должен содержать минимум 8 символов');
        return;
      }
      
      const result = await changePAssword(
        user?.email,
        passwordDialog.old,
        passwordDialog.pass,
        passwordDialog.confirm_pass
      );
      
      if (result) {
        showNotification('success', 'Пароль успешно изменен');
        setPasswordDialog({
          open: false,
          old: '',
          pass: '',
          confirm_pass: '',
          showOld: false,
          showPass: false,
          showConfirmPass: false,
        });
        setSuccess('Пароль успешно изменен');
      } else {
        showNotification('error', 'Не удалось изменить пароль');
      }
    } catch (err) {
      showNotification('error', 'Ошибка при изменении пароля');
      console.error('Ошибка смены пароля:', err);
    }
  };

  const handleLoginChange = async () => {
    try {
      if (!loginData.pass || !loginData.email) {
        showNotification('error', 'Заполните все поля');
        return;
      }
      
      if (loginData.email === user?.email) {
        showNotification('info', 'Логин не изменился');
        cancelLoginChange();
        return;
      }
      
      setLoginData(prev => ({ ...prev, isSaving: true }));
      
      const result = await changeLogin(
        user?.email,
        loginData.email,
        loginData.pass
      );
      
      if (result) {
        setUser({
          ...user,
          email: loginData.email,
        });
        
        showNotification('success', 'Логин успешно изменен');
        setSuccess('Логин успешно изменен');
        setLoginData({
          old: '',
          email: loginData.email,
          pass: '',
          showPass: false,
          showSaveButton: false,
          isSaving: false,
        });
      } else {
        showNotification('error', 'Не удалось изменить логин. Проверьте пароль.');
      }
    } catch (err) {
      showNotification('error', 'Ошибка при изменении логина');
      console.error('Ошибка смены логина:', err);
    } finally {
      setLoginData(prev => ({ ...prev, isSaving: false }));
    }
  };

  const handleNewLoginChange = (e) => {
    const newLogin = e.target.value;
    const showSaveButton = newLogin !== user?.email && newLogin.length > 0;
    
    setLoginData(prev => ({
      ...prev,
      email: newLogin,
      showSaveButton,
    }));
  };

  const handleLoginPasswordChange = (e) => {
    setLoginData(prev => ({
      ...prev,
      pass: e.target.value,
    }));
  };

  const cancelLoginChange = () => {
    setLoginData({
      old: '',
      email: user?.email || '',
      pass: '',
      showPass: false,
      showSaveButton: false,
      isSaving: false,
    });
  };

  const togglePasswordVisibility = (field) => {
    setPasswordDialog(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const toggleLoginPasswordVisibility = () => {
    setLoginData(prev => ({
      ...prev,
      showPass: !prev.showPass
    }));
  };

const loadFileTree = async (root = '') => {
  try {
    setPathSelectorDialog(prev => ({ ...prev, loading: true }));
    
    const response = await fetchFileSystem(root);
    
    setPathSelectorDialog(prev => ({
      ...prev,
      fileTree: response.items || [], 
      currentRoot: response.currentPath || root,
      parentPath: response.parentPath || null,
      platform: response.platform,
      isRoot: response.isRoot || false,
      loading: false
    }));
  } catch (err) {
    console.error('Ошибка загрузки файловой структуры:', err);
    showNotification('error', 'Не удалось загрузить файловую структуру');
    setPathSelectorDialog(prev => ({ ...prev, loading: false }));
  }
};
const renderPathList = (nodes) => {
  if (!nodes || !Array.isArray(nodes)) {
    return (
      <ListItem>
        <ListItemText
          primary="Нет данных"
          secondary="Не удалось загрузить список папок"
          sx={{ textAlign: 'center', py: 2 }}
        />
      </ListItem>
    );
  }

  const folders = nodes.filter(node => node.isDirectory === true);
  
  if (folders.length === 0) {
    return (
      <ListItem>
        <ListItemText
          primary="Папка пуста"
          secondary="В этой папке нет подпапок"
          sx={{ textAlign: 'center', py: 2 }}
        />
      </ListItem>
    );
  }

  return folders.map((node) => {
    const isSelected = pathSelectorDialog.selectedPath === node.path;

    let modifiedText = '';
    if (node.modified) {
      try {
        const modifiedDate = new Date(node.modified);
        modifiedText = modifiedDate.toLocaleString('ru-RU', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      } catch (e) {
        modifiedText = 'Неизвестно';
      }
    }

    const permissionText = node.permissions?.writable ? 'Чтение/Запись' : 'Только чтение';

    return (
      <ListItemButton
        key={node.path}
        onClick={() => handleFolderSelect(node.path)}
        onDoubleClick={() => handleEnterFolder(node.path)}
        selected={isSelected}
        sx={{
          bgcolor: isSelected ? 'primary.light' : 'transparent',
          '&.Mui-selected': {
            bgcolor: 'primary.main',
            color: 'white',
            '&:hover': { bgcolor: 'primary.dark' },
          },
          '&:hover': {
            bgcolor: isSelected ? 'primary.dark' : 'action.hover',
          },
        }}
      >
        <ListItemIcon sx={{ minWidth: 36 }}>
          <FolderIcon />
        </ListItemIcon>
        <Box sx={{ flex: 1 }}>
          <ListItemText 
            primary={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" fontWeight="medium">
                  {node.name}
                </Typography>
                {node.error && (
                  <Tooltip title={node.error}>
                    <ErrorIcon fontSize="small" color="error" />
                  </Tooltip>
                )}
                {!node.permissions?.readable && (
                  <Tooltip title="Нет доступа для чтения">
                    <LockIcon fontSize="small" color="warning" />
                  </Tooltip>
                )}
              </Box>
            }
            secondary={
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="caption" color="text.secondary">
                  {node.path}
                </Typography>
                {modifiedText && (
                  <Typography variant="caption" color="text.secondary">
                    Изменен: {modifiedText}
                  </Typography>
                )}
                <Typography variant="caption" color={node.permissions?.writable ? 'success.main' : 'warning.main'}>
                  {permissionText}
                </Typography>
              </Box>
            }
            secondaryTypographyProps={{
              component: 'div'
            }}
          />
        </Box>
        <ChevronRight sx={{ color: 'action.active', ml: 1 }} />
      </ListItemButton>
    );
  });
};

const renderBreadcrumbs = () => {
  const { currentRoot, platform } = pathSelectorDialog;
  
  if (!currentRoot) {
    return (
      <Chip
        label="Корневая папка"
        size="small"
        color="primary"
        variant="outlined"
      />
    );
  }
  
  if (platform === 'win32') {
    if (currentRoot.startsWith('\\\\')) {
      const parts = currentRoot.split('\\').filter(part => part.trim() !== '');
      
      return [
        <Chip
          key="network"
          label="Сеть"
          size="small"
          onClick={() => loadFileTree('\\\\')}
          clickable
          variant="outlined"
          sx={{ cursor: 'pointer' }}
        />,
        ...parts.map((part, index) => {
          const pathToHere = parts.slice(0, index + 1).join('\\');
          const fullPath = '\\\\' + pathToHere;
          return (
            <React.Fragment key={fullPath}>
              <ChevronRight fontSize="small" sx={{ color: 'text.secondary' }} />
              <Chip
                label={part}
                size="small"
                onClick={() => loadFileTree(fullPath)}
                clickable
                variant={index === parts.length - 1 ? "filled" : "outlined"}
                color={index === parts.length - 1 ? "primary" : "default"}
                sx={{ cursor: 'pointer' }}
              />
            </React.Fragment>
          );
        })
      ];
    } else {
      const driveLetter = currentRoot.substring(0, 2);
      const pathAfterDrive = currentRoot.substring(2);
      const parts = pathAfterDrive.split('\\').filter(part => part.trim() !== '');
      
      return [
        <Chip
          key={driveLetter}
          label={driveLetter}
          size="small"
          onClick={() => loadFileTree(driveLetter + '\\')}
          clickable
          variant="outlined"
          sx={{ cursor: 'pointer' }}
        />,
        ...parts.map((part, index) => {
          const pathToHere = driveLetter + '\\' + parts.slice(0, index + 1).join('\\');
          return (
            <React.Fragment key={pathToHere}>
              <ChevronRight fontSize="small" sx={{ color: 'text.secondary' }} />
              <Chip
                label={part}
                size="small"
                onClick={() => loadFileTree(pathToHere)}
                clickable
                variant={index === parts.length - 1 ? "filled" : "outlined"}
                color={index === parts.length - 1 ? "primary" : "default"}
                sx={{ cursor: 'pointer' }}
              />
            </React.Fragment>
          );
        })
      ];
    }
  } else {
    const parts = currentRoot.split('/').filter(part => part.trim() !== '');
    
    return [
      <Chip
        key="root"
        label="/"
        size="small"
        onClick={() => loadFileTree('/')}
        clickable
        variant="outlined"
        sx={{ cursor: 'pointer' }}
      />,
      ...parts.map((part, index) => {
        const pathToHere = '/' + parts.slice(0, index + 1).join('/');
        return (
          <React.Fragment key={pathToHere}>
            <ChevronRight fontSize="small" sx={{ color: 'text.secondary' }} />
            <Chip
              label={part}
              size="small"
              onClick={() => loadFileTree(pathToHere)}
              clickable
              variant={index === parts.length - 1 ? "filled" : "outlined"}
              color={index === parts.length - 1 ? "primary" : "default"}
              sx={{ cursor: 'pointer' }}
            />
          </React.Fragment>
        );
      })
    ];
  }
};


const openPathSelector = async (settingKey, currentPath) => {
  try {
    const initialRoot = getParentDirectory(currentPath) || '';
    
    setPathSelectorDialog({
      open: true,
      settingKey,
      currentPath,
      currentRoot: initialRoot,
      fileTree: [],
      expandedDirs: new Set(),
      selectedPath: currentPath,
      loading: true
    });
    
    await loadFileTree(initialRoot);
  } catch (err) {
    console.error('Ошибка загрузки файловой структуры:', err);
    showNotification('error', 'Не удалось загрузить файловую структуру');
  }
};
const getParentDirectory = (path) => {
  if (!path) return '';
  
  if (path.includes('\\')) {
    const parts = path.split('\\').filter(p => p.trim() !== '');
    if (parts.length > 1) {
      return parts.slice(0, -1).join('\\');
    }
    if (path.endsWith(':\\')) {
      return '';
    }
    return '';
  }
  
  const parts = path.split('/').filter(p => p.trim() !== '');
  if (parts.length > 1) {
    return '/' + parts.slice(0, -1).join('/');
  }
  return '/';
};


const canGoUp = () => {
  const { currentRoot} = pathSelectorDialog;
  if(!currentRoot||currentRoot.length===0)
    return true;
};
const goUpOneLevel = async () => {
  const { parentPath, currentRoot } = pathSelectorDialog;
  
  if (parentPath !== null && parentPath !== undefined) {
    await loadFileTree(parentPath);
  } 
  else if (currentRoot) {
    const parent = getParentDirectory(currentRoot);
    if (parent !== null && parent !== undefined) {
      await loadFileTree(parent);
    } else {
      await loadFileTree('');
    }
    if(!currentRoot||currentRoot.length===0){
      await loadFileTree('');
    }
  }
};

const handleSelectCurrentFolder = () => {
  const { currentRoot } = pathSelectorDialog;
  if (currentRoot) {
    setPathSelectorDialog(prev => ({
      ...prev,
      selectedPath: currentRoot
    }));
    showNotification('success', 'Текущая папка выбрана');
  }
};

const handleEnterFolder = async (folderPath) => {
  await loadFileTree(folderPath);
};

  const handleDialogSave = () => {
    if (pathSelectorDialog.selectedPath) {
      handleSettingChange(pathSelectorDialog.settingKey, pathSelectorDialog.selectedPath);
      setPathSelectorDialog(prev => ({ ...prev, open: false }));
      showNotification('success', 'Путь сохранен');
    } else {
      showNotification('warning', 'Выберите папку');
    }
  };

  const toggleDirExpansion = (dirPath) => {
    const newSet = new Set(pathSelectorDialog.expandedDirs);
    if (newSet.has(dirPath)) {
      newSet.delete(dirPath);
    } else {
      newSet.add(dirPath);
    }
    setPathSelectorDialog(prev => ({
      ...prev,
      expandedDirs: newSet,
    }));
  };

 const handleFolderSelect = (path) => {
  setPathSelectorDialog(prev => ({
    ...prev,
    selectedPath: path
  }));
};

  const renderPathTree = (nodes, depth = 0) => {
    return nodes.map((node) => {
      if (!node.isDirectory) return null;

      const isExpanded = pathSelectorDialog.expandedDirs.has(node.path);
      const isSelected = pathSelectorDialog.selectedPath === node.path;

      return (
        <React.Fragment key={node.path}>
          <ListItemButton
            onClick={() => handleFolderSelect(node.path)}
            onDoubleClick={() => toggleDirExpansion(node.path)}
            selected={isSelected}
            sx={{
              pl: depth * 4 + 2,
              bgcolor: isSelected ? 'primary.light' : 'transparent',
              '&.Mui-selected': {
                bgcolor: 'primary.main',
                color: 'white',
                '&:hover': { bgcolor: 'primary.dark' },
              },
              '&:hover': {
                bgcolor: isSelected ? 'primary.dark' : 'action.hover',
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 36 }}>
              {isExpanded ? <ExpandMore /> : <ChevronRight />}
            </ListItemIcon>
            <ListItemIcon sx={{ minWidth: 36 }}>
              <FolderIcon />
            </ListItemIcon>
            <ListItemText 
              primary={node.name}
              secondary={node.path}
            />
          </ListItemButton>
          {node.isDirectory && isExpanded && node.children && (
            <Collapse in={isExpanded} timeout="auto" unmountOnExit>
              <List component="div" disablePadding>
                {renderPathTree(node.children, depth + 1)}
              </List>
            </Collapse>
          )}
        </React.Fragment>
      );
    });
  };

  const TimeInputField = ({ setting }) => {
    const [timeValue, setTimeValue] = useState(displayValues[setting.key] || '00:00:00');

    const handleTimeInputChange = (e) => {
      const value = e.target.value;
    
      const filteredValue = value.replace(/[^0-9:]/g, '');
      
      let newValue = filteredValue;
      if (filteredValue.length === 2 && timeValue.length === 1) {
        newValue = filteredValue + ':';
      } else if (filteredValue.length === 5 && timeValue.length === 4) {
        newValue = filteredValue + ':';
      }
      
      setTimeValue(newValue);
      
    
      if (newValue.length === 8) {
        handleTimeChange(setting.key, newValue);
      }
    };

    const handleBlur = () => {
      
      const parts = timeValue.split(':');
      const hh = parts[0]?.padStart(2, '0') || '00';
      const mm = parts[1]?.padStart(2, '0') || '00';
      const ss = parts[2]?.padStart(2, '0') || '00';
      
      const normalizedTime = `${hh}:${mm}:${ss}`;
      setTimeValue(normalizedTime);
      handleTimeChange(setting.key, normalizedTime);
    };

    return (
      <TextField
        fullWidth
        size="small"
        label={setting.description}
        value={timeValue}
        onChange={handleTimeInputChange}
        onBlur={handleBlur}
        disabled={!setting.editable}
        helperText={`Ключ: ${setting.key} | Формат: ЧЧ:ММ:СС`}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <TimeIcon sx={{ color: 'action.active' }} />
            </InputAdornment>
          ),
          inputProps: {
            maxLength: 8,
            pattern: '[0-9:]*',
            placeholder: '00:00:00'
          }
        }}
      />
    );
  };

  const SizeInputField = ({ setting }) => {
    const [sizeInput, setSizeInput] = useState('');
    const [selectedUnit, setSelectedUnit] = useState('МБ');
    useEffect(() => {
      const displayValue = displayValues[setting.key] || '0 Б';
      const match = displayValue.match(/^([\d.]+)\s*([А-ЯA-Z]+)$/i);
      
      if (match) {
        setSizeInput(match[1]);
        setSelectedUnit(match[2]);
      } else {
        const bytes = parseInt(setting.value) || 0;
        if (bytes >= 1073741824) {
          setSelectedUnit('ГБ');
          setSizeInput((bytes / (1024 * 1024 * 1024)).toFixed(2));
        } else if (bytes >= 1048576) {
          setSelectedUnit('МБ');
          setSizeInput((bytes / (1024 * 1024)).toFixed(2));
        } else if (bytes >= 1024) {
          setSelectedUnit('КБ');
          setSizeInput((bytes / 1024).toFixed(2));
        } else {
          setSelectedUnit('Б');
          setSizeInput(bytes.toString());
        }
      }
    }, [setting.key, setting.value]);

    const handleSizeInputChange = (e) => {
      const value = e.target.value;
      // Разрешаем только цифры и точку
      const filteredValue = value.replace(/[^0-9.]/g, '');
      setSizeInput(filteredValue);
    };

    const handleUnitChange = (event, newUnit) => {
      if (newUnit !== null) {
        setSelectedUnit(newUnit);
      }
    };

    const handleBlur = () => {
      if (sizeInput && !isNaN(parseFloat(sizeInput))) {
        const readableValue = `${parseFloat(sizeInput)} ${selectedUnit}`;
        handleSizeChange(setting.key, readableValue, selectedUnit);
      }
    };

    return (
      <Box>
        <TextField
          fullWidth
          size="small"
          label={setting.description}
          value={sizeInput}
          onChange={handleSizeInputChange}
          onBlur={handleBlur}
          disabled={!setting.editable}
          helperText={`Ключ: ${setting.key} | Текущее: ${displayValues[setting.key] || '0 Б'}`}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <StorageIcon sx={{ color: 'action.active' }} />
              </InputAdornment>
            ),
            inputProps: {
              type: 'number',
              step: '0.01',
              min: '0'
            }
          }}
          sx={{ mb: 1 }}
        />
        <ToggleButtonGroup
          value={selectedUnit}
          exclusive
          onChange={handleUnitChange}
          size="small"
          fullWidth
        >
          <ToggleButton value="Б" title="Байты">
            Б
          </ToggleButton>
          <ToggleButton value="КБ" title="Килобайты">
            КБ
          </ToggleButton>
          <ToggleButton value="МБ" title="Мегабайты">
            МБ
          </ToggleButton>
          <ToggleButton value="ГБ" title="Гигабайты">
            ГБ
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>
    );
  };

  const renderSettingField = (setting) => {
    const commonProps = {
      fullWidth: true,
      size: 'small',
      label: setting.description,
      value: setting.value || '',
      onChange: (e) => handleSettingChange(setting.key, e.target.value),
      disabled: !setting.editable,
      helperText: `Ключ: ${setting.key}`,
    };

    // Проверяем наличие единиц измерения
    if (setting.unit === 'seconds') {
      return <TimeInputField setting={setting} />;
    } else if (setting.unit === 'bytes') {
      return <SizeInputField setting={setting} />;
    }

    switch (setting.type) {
      case 'number':
        return (
          <TextField
            {...commonProps}
            type="number"
            InputProps={{ inputProps: { min: 0 } }}
          />
        );
        
      case 'boolean':
        return (
          <FormControlLabel
            control={
              <Switch
                checked={setting.value === 'true'}
                onChange={(e) => handleSettingChange(setting.key, e.target.checked.toString())}
                disabled={!setting.editable}
              />
            }
            label={setting.description}
          />
        );
        
      case 'path':
        return (
          <TextField
            {...commonProps}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <FolderIcon sx={{ mr: 1, color: 'action.active' }} />
                </InputAdornment>
              ),
              endAdornment: setting.editable && (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => openPathSelector(setting.key, setting.value)}
                  >
                    <EditIcon />
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        );
        
      case 'select':
        return (
          <FormControl fullWidth size="small">
            <InputLabel>{setting.description}</InputLabel>
            <Select
              value={setting.value || ''}
              label={setting.description}
              onChange={(e) => handleSettingChange(setting.key, e.target.value)}
              disabled={!setting.editable}
            >
              {setting.options && JSON.parse(setting.options).map(option => (
                <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        );
        
      default:
        return <TextField {...commonProps} />;
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'folders': return <FolderIcon />;
      case 'intervals': return <HourglassIcon />;
      case 'limits': return <SdStorageIcon />;
      case 'notifications': return <NotificationsIcon />;
      case 'security': return <SecurityIcon />;
      case 'ffmpeg': return <SettingsIcon />;
      default: return <SettingsIcon />;
    }
  };

  const getCategoryTitle = (category) => {
    const titles = {
      folders: 'Папки',
      intervals: 'Интервалы времени',
      limits: 'Ограничения размера',
      notifications: 'Уведомления',
      security: 'Безопасность',
      ffmpeg: 'FFmpeg настройки',
    };
    return titles[category] || category;
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Paper 
        elevation={1} 
        sx={{ 
          p: { xs: 2, sm: 3 }, 
          mb: 3, 
          borderRadius: 2,
          backgroundColor: 'background.paper'
        }}
      >
        <Box sx={{ 
          display: 'flex', 
          flexDirection: { xs: 'column', md: 'row' },
          justifyContent: 'space-between', 
          alignItems: { xs: 'flex-start', md: 'center' },
          gap: { xs: 2, md: 0 }
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <SettingsIcon sx={{ fontSize: { xs: 28, sm: 32 }, color: 'primary.main' }} />
            <Box>
              <Typography variant="h5" fontWeight="bold" gutterBottom={false}>
                Настройки системы
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Управление параметрами приложения
              </Typography>
            </Box>
          </Box>
          
          <Box sx={{ 
            display: 'flex', 
            flexDirection: { xs: 'column', sm: 'row', md: 'column', lg: 'row' },
            gap: 1.5,
            mb: 1,
            ml: 1,
            width: { xs: '100%', md: 'auto' }
          }}>
            <Tooltip title="Обновить настройки">
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={loadSettings}
                color="inherit"
                fullWidth={window.innerWidth < 600}
                size="medium"
              >
                Обновить
              </Button>
            </Tooltip>
            <Tooltip title="Сохранить все изменения">
              <Button
                variant="contained"
                startIcon={saving ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                onClick={handleSave}
                disabled={saving}
                color="primary"
                fullWidth={window.innerWidth < 600}
                size="medium"
              >
                {saving ? 'Сохранение...' : 'Сохранить'}
              </Button>
            </Tooltip>
          </Box>
        </Box>
        
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
            {success}
          </Alert>
        )}

        <Grid container spacing={3} width={'100%'}>
          {Object.entries(settings).map(([category, categorySettings]) => (
            <Grid item xs={12} key={category} width={'100%'}>
              <Card width={'100%'}>
                <CardContent width={'100%'}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {getCategoryIcon(category)}
                      <Typography variant="h6" fontWeight="medium">
                        {getCategoryTitle(category)}
                      </Typography>
                    </Box>
                    <Tooltip title="Сбросить настройки категории">
                      <IconButton
                        size="small"
                        onClick={() => setResetDialog({ open: true, category })}
                        disabled={!categorySettings.some(s => s.editable)}
                      >
                        <RestoreIcon />
                      </IconButton>
                    </Tooltip>
                  </Box>
                  
                  <Divider sx={{ mb: 2 }} />
                  
                  <Grid container spacing={2} width={'100%'}>
                    {categorySettings.map((setting) => (
                      <Grid item xs={12} sm={6} md={4} key={setting.key} width={'100%'}>
                        {renderSettingField(setting)}
                      </Grid>
                    ))}
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AccountIcon />
              Настройки учетной записи
            </Typography>
            
            <Box sx={{ 
              display: 'flex', 
              flexDirection: { xs: 'column', md: 'row' },
              gap: 3,
              alignItems: { xs: 'stretch', md: 'flex-start' }
            }}>
              {/* Блок смены логина */}
              <Box sx={{ flex: { xs: 1, md: 2 } }}>
                <Typography variant="subtitle1" gutterBottom color="text.secondary">
                  Смена логина
                </Typography>
                
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                  <TextField
                    fullWidth
                    value={loginData.email}
                    onChange={handleNewLoginChange}
                    placeholder="Введите новый логин"
                    helperText={loginData.showSaveButton ? "Для сохранения введите пароль ниже" : `Текущий логин: ${user?.user?.email}`}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <AccountIcon color="action" />
                        </InputAdornment>
                      ),
                      endAdornment: loginData.showSaveButton && (
                        <InputAdornment position="end">
                          <Box sx={{ display: 'flex', gap: 0.5 }}>
                            <Tooltip title="Сохранить">
                              <IconButton
                                size="small"
                                onClick={handleLoginChange}
                                disabled={loginData.isSaving || !loginData.pass}
                                color="primary"
                              >
                                {loginData.isSaving ? (
                                  <CircularProgress size={20} />
                                ) : (
                                  <CheckIcon />
                                )}
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Отменить">
                              <IconButton
                                size="small"
                                onClick={cancelLoginChange}
                                color="inherit"
                              >
                                <CancelIcon />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        </InputAdornment>
                      ),
                    }}
                  />
                </Box>
                
                {loginData.showSaveButton && (
                  <TextField
                    fullWidth
                    sx={{ mt: 2 }}
                    type={loginData.showPass ? "text" : "password"}
                    label="Пароль"
                    value={loginData.pass}
                    onChange={handleLoginPasswordChange}
                    helperText="Введите пароль для подтверждения"
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={toggleLoginPasswordVisibility}
                            edge="end"
                          >
                            {loginData.showPass ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                )}
              </Box>
              
              <Box sx={{ 
                display: 'flex', 
                alignItems: { xs: 'flex-start', md: 'flex-end' },
                justifyContent: { xs: 'flex-start', md: 'center' },
                width: { xs: '100%', md: 'auto' },
                mt: { xs: 4, md: 4, sm: 0 }
              }}>
                <Button
                  variant="outlined"
                  fullWidth={false}
                  startIcon={<LockIcon />}
                  onClick={() => setPasswordDialog({ ...passwordDialog, open: true })}
                  sx={{ 
                    height: '56px',
                    minWidth: { xs: '100%', md: '200px' }
                  }}
                >
                  Изменить пароль
                </Button>
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Paper>

      <Dialog
        open={resetDialog.open}
        onClose={() => setResetDialog({ open: false, category: null })}
      >
        <DialogTitle>Подтверждение сброса</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Вы уверены, что хотите сбросить {resetDialog.category ? 'настройки категории' : 'все настройки'} к значениям по умолчанию?
          </DialogContentText>
          <DialogContentText variant="caption" color="text.secondary" sx={{ mt: 1 }}>
            Это действие нельзя отменить.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResetDialog({ open: false, category: null })}>
            Отмена
          </Button>
          <Button onClick={handleReset} color="warning" autoFocus>
            Сбросить
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={passwordDialog.open}
        onClose={() => setPasswordDialog({ ...passwordDialog, open: false })}
        maxWidth="sm"
      >
        <DialogTitle>Изменение пароля</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                type={passwordDialog.showOld ? "text" : "password"}
                label="Старый пароль"
                value={passwordDialog.old}
                onChange={(e) => setPasswordDialog({ ...passwordDialog, old: e.target.value })}
                helperText="Минимум 8 символов"
                fullWidth
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => togglePasswordVisibility('showOld')}
                        edge="end"
                      >
                        {passwordDialog.showOld ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                type={passwordDialog.showPass ? "text" : "password"}
                label="Новый пароль"
                value={passwordDialog.pass}
                onChange={(e) => setPasswordDialog({ ...passwordDialog, pass: e.target.value })}
                helperText="Минимум 8 символов"
                fullWidth
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => togglePasswordVisibility('showPass')}
                        edge="end"
                      >
                        {passwordDialog.showPass ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                type={passwordDialog.showConfirmPass ? "text" : "password"}
                label="Подтверждение пароля"
                value={passwordDialog.confirm_pass}
                onChange={(e) => setPasswordDialog({ ...passwordDialog, confirm_pass: e.target.value })}
                error={passwordDialog.pass !== passwordDialog.confirm_pass}
                helperText={
                  passwordDialog.pass !== passwordDialog.confirm_pass 
                    ? 'Пароли не совпадают' 
                    : 'Повторите новый пароль'
                }
                fullWidth
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => togglePasswordVisibility('showConfirmPass')}
                        edge="end"
                      >
                        {passwordDialog.showConfirmPass ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPasswordDialog({ 
            ...passwordDialog, 
            open: false,
            old: '',
            pass: '',
            confirm_pass: '',
          })}>
            Отмена
          </Button>
          <Button 
            onClick={handlePasswordChange} 
            variant="contained"
            disabled={
              !passwordDialog.old || 
              !passwordDialog.pass || 
              !passwordDialog.confirm_pass ||
              passwordDialog.pass !== passwordDialog.confirm_pass ||
              passwordDialog.pass.length < 8
            }
          >
            Изменить пароль
          </Button>
        </DialogActions>
      </Dialog>
<PathSelectorDialog
  open={pathSelectorDialog.open}
  onClose={() => setPathSelectorDialog(prev => ({ ...prev, open: false }))}
  type="folder" 
  title="Выбор папки"
  buttonText="Сохранить путь"
  currentPath={pathSelectorDialog.currentPath}
  onPathSelected={(selectedPath) => {
    handleSettingChange(pathSelectorDialog.settingKey, selectedPath);
    showNotification('success', 'Путь сохранен');
  }}
  fetchFileSystem={fetchFileSystem}
  showNotification={showNotification}
/>
    </Box>
  );
};

export default Settings;