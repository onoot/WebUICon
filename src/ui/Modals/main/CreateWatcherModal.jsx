import React, { useState, useEffect } from 'react';
import { 
  fetchPresets, 
  createWatcher,
  updateWatcher,
  fetchSettings,
  fetchFileSystem,
  fetchRenameRules
} from '../../../http/dashboard';
import PathSelectorDialog from '../PathSelectorDialog';
import {
  Box,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  Alert,
  FormHelperText,
  Chip,
  LinearProgress,
  Button,
  IconButton,
  InputAdornment,
} from '@mui/material';
import {
  Folder as FolderIcon,
  Edit as EditIcon,
  Info as InfoIcon,
} from '@mui/icons-material';

const CreateWatcherModal = ({ isOpen, onClose, onCreated, onUpdated, watcher, mode = 'create', showNotification }) => {
  const [watchDir, setWatchDir] = useState('');
  const [outputDir, setOutputDir] = useState('');
  const [preset, setPreset] = useState('');
  const [renameRule, setRenameRule] = useState('none');
  const [fileExtension, setFileExtension] = useState('mkv');
  
  const [presets, setPresets] = useState([]);
  const [renameRules, setRenameRules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [renameRuleDetails, setRenameRuleDetails] = useState(null);
  const [presetDetails, setPresetDetails] = useState(null);

  const [watchDirDialog, setWatchDirDialog] = useState({
    open: false,
    type: 'folder',
    title: 'Выберите директорию для наблюдения',
    buttonText: 'Выбрать папку',
    currentPath: ''
  });

  const [outputDirDialog, setOutputDirDialog] = useState({
    open: false,
    type: 'folder',
    title: 'Выберите выходную директорию',
    buttonText: 'Выбрать папку',
    currentPath: ''
  });

  const extractSettingValue = (settings, key, defaultValue = '') => {
    if (!settings || !Array.isArray(settings)) return defaultValue;
    
    const setting = settings.find(item => item.key === key);
    return setting ? setting.value : defaultValue;
  };

  const buildFullPath = (basePath, relativePath) => {
    if (!basePath) return relativePath;
    if (!relativePath) return basePath;
    
    if (relativePath.match(/^[A-Za-z]:\\/) || relativePath.startsWith('/') || relativePath.startsWith('\\')) {
      return relativePath;
    }
    
    const separator = basePath.includes('\\') ? '\\' : '/';
    const cleanBase = basePath.endsWith(separator) ? basePath.slice(0, -1) : basePath;
    
    return `${cleanBase}${separator}${relativePath}`;
  };

  useEffect(() => {
    if (isOpen) {
      const originalStyle = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      
      return () => {
        document.body.style.overflow = originalStyle;
        document.documentElement.style.overflow = '';
      };
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      Promise.all([
        fetchSettings(),
        fetchPresets(),
        fetchRenameRules()
      ])
      .then(([settingsData, presetsData, renameRulesData]) => {
        if (mode === 'edit' && watcher) {
          setWatchDir(watcher.watch_dir || '');
          setOutputDir(watcher.output_dir || '');
          setPreset(watcher.Preset?.name || '');
          setRenameRule(watcher.rename_rule_id ? watcher.rename_rule_id.toString() : 'none');
          setFileExtension(watcher.file_extension || 'mkv');
          setPresetDetails(watcher.Preset || null);
        } else {
          const projectRoot = extractSettingValue(settingsData, 'media_path', '');
          const defaultWatchDir = extractSettingValue(settingsData, 'watch_folder', '');
          const defaultOutputDir = extractSettingValue(settingsData, 'default_output_path', '');
          
          const fullWatchDir = buildFullPath(projectRoot, defaultWatchDir);
          const fullOutputDir = buildFullPath(projectRoot, defaultOutputDir);
          
          setWatchDir(fullWatchDir);
          setOutputDir(fullOutputDir);
          setPreset('');
          setRenameRule('none');
          setFileExtension('mkv');
          setPresetDetails(null);
        }

        setPresets(presetsData || []);
        
        if (mode === 'create' && presetsData && presetsData.length > 1) {
          const secondPreset = presetsData[1]; 
          setPreset(secondPreset.name);
          setPresetDetails(secondPreset);
        } else if (mode === 'create' && presetsData && presetsData.length > 0) {
          const firstPreset = presetsData[0];
          setPreset(firstPreset.name);
          setPresetDetails(firstPreset);
        }

        setRenameRules(renameRulesData || []);
        if (mode !== 'edit') {
          setRenameRule('none');
          setRenameRuleDetails(null);
        }
        
        setError('');
      })
      .catch(err => {
        console.error('Ошибка загрузки данных:', err);
        setError('Не удалось загрузить необходимые данные');
      });

    }
  }, [isOpen, mode, watcher]);
useEffect(() => {
  const handleEscape = (e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  document.addEventListener('keydown', handleEscape);
  return () => document.removeEventListener('keydown', handleEscape);
}, [onClose]);
  useEffect(() => {
    const selectedPreset = presets.find(p => p.name === preset);
    setPresetDetails(selectedPreset || null);
  }, [preset, presets]);

  useEffect(() => {
    if (renameRule && renameRule !== 'none') {
      const selectedRule = renameRules.find(r => r.id === parseInt(renameRule));
      setRenameRuleDetails(selectedRule || null);
    } else {
      setRenameRuleDetails(null);
    }
  }, [renameRule, renameRules]);

  const handleWatchDirSelect = (path) => {
    setWatchDir(path);
    setWatchDirDialog(prev => ({ ...prev, open: false }));
  };

  const handleOutputDirSelect = (path) => {
    setOutputDir(path);
    setOutputDirDialog(prev => ({ ...prev, open: false }));
  };

  const openWatchDirSelector = () => {
    setWatchDirDialog({
      open: true,
      type: 'folder',
      title: 'Выберите директорию для наблюдения',
      buttonText: 'Выбрать папку',
      currentPath: watchDir || ''
    });
  };

  const openOutputDirSelector = () => {
    setOutputDirDialog({
      open: true,
      type: 'folder',
      title: 'Выберите выходную директорию',
      buttonText: 'Выбрать папку',
      currentPath: outputDir || ''
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!watchDir) {
      setError('Пожалуйста, выберите директорию для наблюдения');
      return;
    }
    
    if (!outputDir) {
      setError('Пожалуйста, выберите выходную директорию');
      return;
    }
    
    if (!preset) {
      setError('Пожалуйста, выберите пресет');
      return;
    }

    const selectedPreset = presets.find(p => p.name === preset);
    if (!selectedPreset) {
      setError('Выбранный пресет не найден');
      return;
    }

    setLoading(true);
    
    try {
      const watcherData = { 
        watch_dir: watchDir,
        output_dir: outputDir,
        preset_id: selectedPreset.id,
        rename_rule_id: renameRule !== 'none' ? parseInt(renameRule) : null,
        file_extension: fileExtension
      };

      if (mode === 'edit' && watcher) {
        await updateWatcher(watcher.id, watcherData);
        if (onUpdated) onUpdated();
      } else {
        await createWatcher(watcherData);
        if (onCreated) onCreated();
      }
      
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || 'Не удалось создать наблюдатель');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const renameOptions = [
    { value: 'none', label: 'Без переименования', description: 'Файлы не будут переименовываться' },
    ...(renameRules.map(rule => ({
      value: rule.id.toString(),
      label: rule.name,
      description: rule.description
    })))
  ];

  return (
    <>
      <div className="modal show d-block" tabIndex="-1" style={{ zIndex: 1050 }}>
        <div className="modal-dialog modal-xl">
          <div className="modal-content">
            <div className="modal-header">
              <h5>
                {mode === 'edit' ? (
                  <>
                    <EditIcon fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
                    Редактировать наблюдателя
                  </>
                ) : (
                  'Создать наблюдателя'
                )}
              </h5>
              <button type="button" className="btn-close" onClick={onClose}></button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: '0 24px 24px' }}>
              {error && (
                <Box sx={{ mb: 2 }}>
                  <Alert severity="error" onClose={() => setError('')}>
                    {error}
                  </Alert>
                </Box>
              )}

              {loading && (
                <Box sx={{ mb: 2 }}>
                  <LinearProgress />
                </Box>
              )}

              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle1" gutterBottom>
                  Выбор директорий
                </Typography>

                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Директория наблюдения
                  </Typography>
                  
                  <TextField
                    fullWidth
                    value={watchDir}
                    onClick={openWatchDirSelector}
                    placeholder="Нажмите для выбора папки"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <FolderIcon color="action" />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            size="small"
                            onClick={openWatchDirSelector}
                          >
                            <EditIcon />
                          </IconButton>
                        </InputAdornment>
                      ),
                      readOnly: true,
                    }}
                    sx={{ 
                      cursor: 'pointer',
                      '& .MuiInputBase-input': {
                        cursor: 'pointer',
                      }
                    }}
                  />
                  
                  {watchDir && (
                    <Chip 
                      label={watchDir} 
                      size="small" 
                      color="primary" 
                      variant="outlined" 
                      sx={{ mt: 1 }}
                      onDelete={() => setWatchDir('')}
                    />
                  )}
                  {mode === 'create' && (
                    <FormHelperText>
                      Используется папка по умолчанию из настроек
                    </FormHelperText>
                  )}
                </Box>

                <Divider sx={{ my: 2 }} />

                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Выходная директория
                  </Typography>
                  
                  <TextField
                    fullWidth
                    value={outputDir}
                    onClick={openOutputDirSelector}
                    placeholder="Нажмите для выбора папки"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <FolderIcon color="action" />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            size="small"
                            onClick={openOutputDirSelector}
                          >
                            <EditIcon />
                          </IconButton>
                        </InputAdornment>
                      ),
                      readOnly: true,
                    }}
                    sx={{ 
                      cursor: 'pointer',
                      '& .MuiInputBase-input': {
                        cursor: 'pointer',
                      }
                    }}
                  />
                  
                  {outputDir && (
                    <Chip 
                      label={outputDir} 
                      size="small" 
                      color="primary" 
                      variant="outlined" 
                      sx={{ mt: 1 }}
                      onDelete={() => setOutputDir('')}
                    />
                  )}
                  {mode === 'create' && (
                    <FormHelperText>
                      Используется папка по умолчанию из настроек
                    </FormHelperText>
                  )}
                </Box>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle1" gutterBottom>
                  Настройки обработки
                </Typography>

                <Box sx={{ mb: 2 }}>
                  <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                    <InputLabel>Пресет</InputLabel>
                    <Select
                      value={preset}
                      onChange={(e) => setPreset(e.target.value)}
                      label="Пресет"
                      required
                      renderValue={(selected) => {
                        if (!selected) {
                          return <Typography color="text.secondary">Выберите пресет</Typography>;
                        }
                        const selectedPreset = presets.find(p => p.name === selected);
                        return selectedPreset ? selectedPreset.name : selected;
                      }}
                    >
                      {presets.map(p => (
                        <MenuItem key={p.id} value={p.name}>
                          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                            <Typography>{p.name}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {p.video_codec} {p.format && `| ${p.format}`} {p.category && `| ${p.category}`}
                            </Typography>
                          </Box>
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>

                <Box sx={{ mb: 3 }}>
                  <TextField
                    label="Расширение файлов"
                    value={fileExtension}
                    onChange={(e) => setFileExtension(e.target.value.replace(/^\./, ''))}
                    size="small"
                    sx={{ width: 140 }}
                    placeholder="mkv"
                    helperText="Файлы с этим расширением будут обрабатываться"
                  />
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    Правило переименования файлов
                    <InfoIcon fontSize="small" color="action" titleAccess="Выберите правило для переименования обработанных файлов" />
                  </Typography>
                  
                  <FormControl fullWidth size="small">
                    <InputLabel>Указать</InputLabel>
                    <Select
                      value={renameRule}
                      onChange={(e) => setRenameRule(e.target.value)}
                      label="Указать"
                      renderValue={(selected) => {
                        if (!selected) {
                          return <Typography color="text.secondary">Выберите правило</Typography>;
                        }
                        
                        const option = renameOptions.find(opt => opt.value === selected);
                        
                        // Отображаем "Без переименования" для значения 'none'
                        if (selected === 'none') {
                          return 'Без переименования';
                        }
                        
                        return option ? option.label : selected;
                      }}
                    >
                      {renameOptions.map(opt => (
                        <MenuItem key={opt.value} value={opt.value}>
                          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                            <Typography>{opt.label}</Typography>
                            {opt.description && (
                              <Typography variant="caption" color="text.secondary">
                                {opt.description}
                              </Typography>
                            )}
                          </Box>
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  
                  {renameRule !== 'none' && renameRuleDetails && (
                    <Box sx={{ 
                      mt: 2, 
                      p: 1.5, 
                      bgcolor: 'background.default', 
                      borderRadius: 1,
                      borderLeft: '3px solid',
                      borderColor: 'primary.main'
                    }}>
                      <Typography variant="caption" fontWeight={500} display="block" gutterBottom>
                        Детали выбранного правила:
                      </Typography>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                        <Typography variant="caption" color="text.secondary">
                          <strong>Формат вывода:</strong> <code>{renameRuleDetails.output_format}</code>
                        </Typography>
                        {renameRuleDetails.example_input && renameRuleDetails.example_output && (
                          <Box sx={{ mt: 1 }}>
                            <Chip 
                              size="small" 
                              label="Пример" 
                              color="primary" 
                              variant="outlined"
                              sx={{ mr: 1 }}
                            />
                            <Typography variant="caption" component="span">
                              Вход: <code>{renameRuleDetails.example_input}</code> → 
                              Выход: <code>{renameRuleDetails.example_output}</code>
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </Box>
                  )}
                </Box>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ mb: 3, p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Сводка
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  Наблюдатель будет мониторить <strong>{watchDir || '[не выбрано]'}</strong> на наличие новых файлов
                  с расширением <strong>.{fileExtension}</strong>, обрабатывать их с использованием пресета{' '}
                  <strong>{preset || '[не выбран]'}</strong>.
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  {renameRule === 'none' ? (
                    'Файлы не будут переименовываться.'
                  ) : renameRuleDetails ? (
                    <span>
                      Файлы будут переименованы по правилу: <strong>{renameRuleDetails.name}</strong>
                      {renameRuleDetails.description && ` (${renameRuleDetails.description})`}
                    </span>
                  ) : (
                    'Правило переименования будет применено к обработанным файлам.'
                  )}
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  Результаты будут сохраняться в <strong>{outputDir || '[не выбрано]'}</strong>.
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Примечание: Наблюдатель работает непрерывно в фоновом режиме до отключения.
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                <button type="button" className="btn btn-secondary" onClick={onClose}>
                  Отмена
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  disabled={loading || !watchDir || !outputDir || !preset}
                >
                  {loading ? (
                    mode === 'edit' ? 'Сохранение...' : 'Создание...'
                  ) : mode === 'edit' ? 'Сохранить изменения' : 'Создать наблюдателя'}
                </button>
              </Box>
            </form>
          </div>
        </div>
      </div>
      <div 
        className="modal-backdrop show" 
        style={{ zIndex: 1040 }}
        onClick={onClose}
      ></div>

      <PathSelectorDialog
        open={watchDirDialog.open}
        onClose={() => setWatchDirDialog(prev => ({ ...prev, open: false }))}
        type={watchDirDialog.type}
        title={watchDirDialog.title}
        buttonText={watchDirDialog.buttonText}
        currentPath={watchDirDialog.currentPath}
        onPathSelected={handleWatchDirSelect}
        fetchFileSystem={fetchFileSystem}
        showNotification={showNotification}
      />

      <PathSelectorDialog
        open={outputDirDialog.open}
        onClose={() => setOutputDirDialog(prev => ({ ...prev, open: false }))}
        type={outputDirDialog.type}
        title={outputDirDialog.title}
        buttonText={outputDirDialog.buttonText}
        currentPath={outputDirDialog.currentPath}
        onPathSelected={handleOutputDirSelect}
        fetchFileSystem={fetchFileSystem}
        showNotification={showNotification}
      />
    </>
  );
};

CreateWatcherModal.defaultProps = {
  mode: 'create',
  watcher: null,
  onCreated: () => {},
  onUpdated: () => {},
  showNotification: () => {}
};

export default CreateWatcherModal;