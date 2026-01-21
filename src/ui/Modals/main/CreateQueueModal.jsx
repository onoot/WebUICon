import React, { useState, useEffect } from 'react';
import { 
  fetchFileSystem, 
  fetchPresets, 
  fetchRenameRules, 
  createQueueItem,
  fetchCategories,
  fetchSettings 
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
  Tabs,
  Tab,
  Paper,
  Divider,
  Button,
  Alert,
  Chip,
  IconButton,
  InputAdornment,
  FormHelperText,
} from '@mui/material';
import {
  Folder as FolderIcon,
  InsertDriveFile as FileIcon,
  Edit as EditIcon,
} from '@mui/icons-material';

const CreateQueueModal = ({ isOpen, onClose, onCreated, showNotification }) => {
  const [mode, setMode] = useState('file');
  const [selectedInput, setSelectedInput] = useState('');
  const [selectedOutputDir, setSelectedOutputDir] = useState('');
  const [fileExtension, setFileExtension] = useState('mkv'); 
  const [renameRuleId, setRenameRuleId] = useState('');
  const [presetId, setPresetId] = useState('');
  const [categoryId, setCategoryId] = useState('');  

  const [presets, setPresets] = useState([]);
  const [renameRules, setRenameRules] = useState([]);
  const [categories, setCategories] = useState([]);  
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingRules, setLoadingRules] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(false); 
  const [error, setError] = useState('');

  const [inputPathDialog, setInputPathDialog] = useState({
    open: false,
    type: 'file',
    title: 'Выберите файл',
    buttonText: 'Выбрать файл',
    currentPath: ''
  });

  const [outputPathDialog, setOutputPathDialog] = useState({
    open: false,
    type: 'folder',
    title: 'Выберите выходную папку',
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
    
    // Если relativePath уже абсолютный путь, вернуть его
    if (relativePath.match(/^[A-Za-z]:\\/) || relativePath.startsWith('/') || relativePath.startsWith('\\')) {
      return relativePath;
    }
    
    // Убедимся что basePath заканчивается разделителем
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
  const handleEscape = (e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  document.addEventListener('keydown', handleEscape);
  return () => document.removeEventListener('keydown', handleEscape);
}, [onClose]);
  useEffect(() => {
    if (isOpen) {
      Promise.all([
        fetchSettings(),
        fetchCategories(),
        fetchPresets(),
        fetchRenameRules()
      ])
      .then(([settingsData, categoriesData, presetsData, renameRulesData]) => {
        setSettings(settingsData || []);
        
        setCategories(categoriesData || []);
        if (categoriesData && categoriesData.length >= 2) {
          setCategoryId(categoriesData[1].id); 
        } else if (categoriesData && categoriesData.length > 0) {
          setCategoryId(categoriesData[0].id); 
        }

        setPresets(presetsData || []);
        if (presetsData && presetsData.length >= 2) {
          const firstPreset = presetsData[1];
          setPresetId(firstPreset.id);
        } else if (presetsData && presetsData.length > 0) {
          const firstPreset = presetsData[0];
          setPresetId(firstPreset.id);
        }

        setRenameRules(renameRulesData || []);
        if (renameRulesData && renameRulesData.length > 0) {
          const defaultRule = renameRulesData.find(r => r.is_default) || renameRulesData[0];
          setRenameRuleId(defaultRule.id);
        }

        // Устанавливаем дефолтные пути из настроек
        const projectRoot = extractSettingValue(settingsData, 'media_path', '');
        const defaultInputPath = extractSettingValue(settingsData, 'default_input_path', 'input');
        const defaultOutputPath = extractSettingValue(settingsData, 'default_output_path', 'output');
        
        // Строим полные пути
        const fullInputPath = buildFullPath(projectRoot, defaultInputPath);
        const fullOutputPath = buildFullPath(projectRoot, defaultOutputPath);
        
        setSelectedOutputDir(fullOutputPath);
        
        if (mode === 'folder') {
          setSelectedInput(fullInputPath);
        }

        setError('');
      })
      .catch(err => {
        console.error('Ошибка загрузки данных:', err);
        setError('Не удалось загрузить необходимые данные');
      })
      .finally(() => {
        setLoadingCategories(false);
        setLoadingRules(false);
      });

      //(чтобы не сбрасывать дефолтный путь)
      if (mode === 'file') {
        setSelectedInput('');
      }
      setFileExtension('mkv');
    }
  }, [isOpen, mode]);

  const handleInputPathSelect = (path) => {
    setSelectedInput(path);
    setInputPathDialog(prev => ({ ...prev, open: false }));
  };

  const handleOutputPathSelect = (path) => {
    setSelectedOutputDir(path);
    setOutputPathDialog(prev => ({ ...prev, open: false }));
  };

  const openInputPathSelector = () => {
    setInputPathDialog({
      open: true,
      type: mode === 'file' ? 'file' : 'folder',
      title: mode === 'file' ? 'Выберите файл' : 'Выберите папку',
      buttonText: mode === 'file' ? 'Выбрать файл' : 'Выбрать папку',
      currentPath: selectedInput || ''
    });
  };

  const openOutputPathSelector = () => {
    setOutputPathDialog({
      open: true,
      type: 'folder',
      title: 'Выберите выходную папку',
      buttonText: 'Выбрать папку',
      currentPath: selectedOutputDir || ''
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedInput) {
      setError(mode === 'file' ? 'Выберите файл' : 'Выберите папку');
      return;
    }
    
    if (!selectedOutputDir) {
      setError('Выберите выходную папку');
      return;
    }
    
    if (!fileExtension) {
      setError('Укажите расширение файла');
      return;
    }
    
    if (!presetId) {
      setError('Выберите пресет');
      return;
    }
    
    if (!categoryId) {
      setError('Выберите категорию');
      return;
    }

    setLoading(true);
    try {
      let outputPath = selectedOutputDir;
      
      if (!outputPath.endsWith('/') && !outputPath.endsWith('\\')) {
        outputPath += '/';
      }

      const renameData = renameRuleId ? renameRuleId : null;

      await createQueueItem({
        input_path: selectedInput,
        input_mode: mode,
        output_path: outputPath,  
        fileExtension: fileExtension.startsWith('.') ? fileExtension : `.${fileExtension}`, 
        output_mode: 'file',
        preset_id: presetId,
        category_Id: categoryId,  
        rename_rule_id: renameData,
      });

      onCreated();
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || 'Не удалось создать задачу');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const renameOptions = renameRules
    .filter(rule => rule.is_active)
    .map(rule => ({
      value: rule.id,
      label: rule.name,
      description: rule.description,
      example: rule.example_output
    }));

  const presetOptions = presets.map(preset => ({
    value: preset.id,
    label: preset.name,
    description: preset.description
  }));

  const categoryOptions = categories.map(category => ({
    value: category.id,
    label: category.name,
    description: category.description || ''
  }));

  const selectedRule = renameRules.find(r => r.id === renameRuleId);
  const selectedPreset = presets.find(p => p.id === presetId);
  const selectedCategory = categories.find(c => c.id === categoryId);

  return (
    <>
      <div className="modal show d-block" tabIndex="-1" style={{ zIndex: 1050}}>
        <div className="modal-dialog modal-xl">
          <div className="modal-content">
            <div className="modal-header">
              <h5>Создание новой задачи</h5>
              <button type="button" className="btn-close" onClick={onClose}></button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: '0 24px 24px' }}>
              {error && (
                <Box sx={{ mb: 2 }}>
                  <Alert severity="error">{error}</Alert>
                </Box>
              )}

              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle1" gutterBottom>
                  Режим работы
                </Typography>
                <Tabs
                  value={mode}
                  onChange={(e, v) => {
                    setMode(v);
                    if (v === 'folder' && settings.length > 0) {
                      const projectRoot = extractSettingValue(settings, 'media_path', '');
                      const defaultInputPath = extractSettingValue(settings, 'default_input_path', 'input');
                      const fullInputPath = buildFullPath(projectRoot, defaultInputPath);
                      setSelectedInput(fullInputPath);
                    } else {
                      setSelectedInput('');
                    }
                    setError('');
                  }}
                  sx={{ borderBottom: 1, borderColor: 'divider' }}
                >
                  <Tab label="Один файл" value="file" />
                  <Tab label="Файлы в папке" value="folder" />
                </Tabs>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                  {mode === 'file' 
                    ? 'Выберите один файл для обработки' 
                    : 'Выберите папку для обработки всех файлов внутри'}
                </Typography>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" gutterBottom>
                  {mode === 'file' ? 'Выберите входной файл' : 'Выберите входную папку'}
                </Typography>
                
                <TextField
                  fullWidth
                  value={selectedInput}
                  onClick={openInputPathSelector}
                  placeholder={mode === 'file' ? 'Нажмите для выбора файла' : 'Нажмите для выбора папки'}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        {mode === 'file' ? <FileIcon color="action" /> : <FolderIcon color="action" />}
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={openInputPathSelector}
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
                
                {selectedInput && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                    <Chip 
                      label={selectedInput} 
                      size="small" 
                      color="primary" 
                      variant="outlined"
                      onDelete={() => setSelectedInput('')}
                    />
                    {mode === 'folder' && (
                      <FormHelperText>
                        Используется папка по умолчанию из настроек
                      </FormHelperText>
                    )}
                  </Box>
                )}
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Выберите выходную папку
                </Typography>

                <TextField
                  fullWidth
                  value={selectedOutputDir}
                  onClick={openOutputPathSelector}
                  placeholder="Нажмите для выбора выходной папки"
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
                          onClick={openOutputPathSelector}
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

                {selectedOutputDir && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                    <Chip 
                      label={selectedOutputDir} 
                      size="small" 
                      color="primary" 
                      variant="outlined"
                      onDelete={() => {
                        const projectRoot = extractSettingValue(settings, 'media_path', '');
                        const defaultOutputPath = extractSettingValue(settings, 'default_output_path', 'output');
                        const fullOutputPath = buildFullPath(projectRoot, defaultOutputPath);
                        setSelectedOutputDir(fullOutputPath);
                      }}
                    />
                    <FormHelperText>
                      Используется папка по умолчанию из настроек
                    </FormHelperText>
                  </Box>
                )}

                <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                  <TextField
                    label="Расширение файла"
                    value={fileExtension}
                    onChange={(e) => setFileExtension(e.target.value.replace(/^\./, ''))}
                    size="small"
                    sx={{ width: 140 }}
                    helperText="Например: .mkv, .mp4"
                    placeholder="mkv"
                  />
                </Box>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ mb: 2 }}>
                <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                  <InputLabel>Категория</InputLabel>
                  <Select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    label="Категория"
                    disabled={loadingCategories}
                  >
                    {categoryOptions.map(opt => (
                      <MenuItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                  <InputLabel>Пресет</InputLabel>
                  <Select
                    value={presetId}
                    onChange={(e) => setPresetId(e.target.value)}
                    label="Пресет"
                  >
                    {presetOptions.map(opt => (
                      <MenuItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {selectedPreset && selectedPreset.description && (
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block', fontStyle: 'italic' }}>
                    {selectedPreset.description}
                  </Typography>
                )}

                <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                  <InputLabel>Правило переименования</InputLabel>
                  <Select
                    value={renameRuleId}
                    onChange={(e) => setRenameRuleId(e.target.value)}
                    label="Правило переименования"
                    disabled={loadingRules}
                  >
                    <MenuItem value="">
                      <Typography color="text.secondary">Не переименовывать</Typography>
                    </MenuItem>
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

                {selectedRule && selectedRule.example_output && (
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                    Пример: {selectedRule.example_input} → {selectedRule.example_output}
                  </Typography>
                )}

                {selectedRule && selectedRule.description && (
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block', fontStyle: 'italic' }}>
                    {selectedRule.description}
                  </Typography>
                )}
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                <button type="button" className="btn btn-secondary" onClick={onClose}>
                  Отмена
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Создание...' : 'Создать задачу'}
                </button>
              </Box>
            </form>
          </div>
        </div>
      </div>
      
      <div 
        className="modal-backdrop show" 
        style={{ zIndex: 1000 }}
        onClick={onClose}
      ></div>

      <PathSelectorDialog
        open={inputPathDialog.open}
        onClose={() => setInputPathDialog(prev => ({ ...prev, open: false }))}
        type={inputPathDialog.type}
        title={inputPathDialog.title}
        buttonText={inputPathDialog.buttonText}
        currentPath={inputPathDialog.currentPath}
        onPathSelected={handleInputPathSelect}
        fetchFileSystem={fetchFileSystem}
        showNotification={showNotification}
      />

      <PathSelectorDialog
        open={outputPathDialog.open}
        onClose={() => setOutputPathDialog(prev => ({ ...prev, open: false }))}
        type={outputPathDialog.type}
        title={outputPathDialog.title}
        buttonText={outputPathDialog.buttonText}
        currentPath={outputPathDialog.currentPath}
        onPathSelected={handleOutputPathSelect}
        fetchFileSystem={fetchFileSystem}
        showNotification={showNotification}
      />
    </>
  );
};

export default CreateQueueModal;