// client/src/ui/Modals/main/CreatePresetModal.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { createPreset, updatePreset, fetchCategories } from '../../../http/dashboard';
import {
  Box,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  Alert,
  FormControlLabel,
  Switch,
  Chip,
  Button,
  IconButton,
  Grid,
  Tooltip,
  FormHelperText,
  Collapse,
  Divider,
} from '@mui/material';
import {
  Add as AddIcon,
  Remove as RemoveIcon,
  Code as CodeIcon,
  Close as CloseIcon,
  Save as SaveIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
} from '@mui/icons-material';

// ============================
// КОНФИГУРАЦИЯ СОВМЕСТИМОСТИ
// ============================
const FFMPEG_COMPATIBILITY_CONFIG = {
  videoCodecs: [
    { 
      value: 'libsvtav1', 
      label: 'SVT-AV1 (AV1)', 
      description: 'libsvtav1 - современный кодек AV1',
      supportedParams: {
        preset: { min: 0, max: 13, default: 6, step: 1 },
        crf: { min: 0, max: 63, default: 28, step: 1 },
        gop: { min: 0, default: 48, step: 1 },
        pix_fmt: ['yuv420p', 'yuv420p10le'],
        svtav1_params: true,
        film_grain: { min: 0, max: 50, default: 0, step: 1 },
        requires: [],
        conflicts: ['-x264-params', '-vp9_params', '-hevc_params']
      }
    },
    { 
      value: 'libaom-av1', 
      label: 'AOM AV1', 
      description: 'libaom-av1 - оригинальный AV1 кодек',
      supportedParams: {
        preset: { min: 0, max: 12, default: 6, step: 1 },
        crf: { min: 0, max: 63, default: 32, step: 1 },
        gop: { min: 0, default: 120, step: 1 },
        pix_fmt: ['yuv420p', 'yuv420p10le', 'yuv422p', 'yuv422p10le', 'yuv444p', 'yuv444p10le'],
        svtav1_params: false,
        requires: [],
        conflicts: ['-svtav1-params', '-x264-params']
      }
    },
    { 
      value: 'libx264', 
      label: 'x264 (H.264/AVC)', 
      description: 'libx264 - H.264/AVC кодек',
      supportedParams: {
        preset: ['ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow', 'slower', 'veryslow', 'placebo'],
        crf: { min: 0, max: 51, default: 23, step: 1 },
        gop: { min: 0, default: 60, step: 1 },
        pix_fmt: ['yuv420p', 'yuv422p', 'yuv444p'],
        profile: ['baseline', 'main', 'high', 'high10', 'high422', 'high444'],
        level: ['1.0', '1.1', '1.2', '1.3', '2.0', '2.1', '2.2', '3.0', '3.1', '3.2', '4.0', '4.1', '4.2', '5.0', '5.1', '5.2'],
        requires: [],
        conflicts: ['-svtav1-params', '-vp9_params']
      }
    },
    { 
      value: 'libx265', 
      label: 'x265 (H.265/HEVC)', 
      description: 'libx265 - H.265/HEVC кодек',
      supportedParams: {
        preset: ['ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow', 'slower', 'veryslow', 'placebo'],
        crf: { min: 0, max: 51, default: 28, step: 1 },
        gop: { min: 0, default: 60, step: 1 },
        pix_fmt: ['yuv420p', 'yuv420p10le', 'yuv422p', 'yuv422p10le', 'yuv444p', 'yuv444p10le'],
        requires: [],
        conflicts: ['-svtav1-params', '-vp9_params', '-x264-params']
      }
    },
    { 
      value: 'libvpx-vp9', 
      label: 'VP9', 
      description: 'libvpx-vp9 - кодек Google VP9',
      supportedParams: {
        preset: { min: 0, max: 5, default: 2, step: 1 },
        crf: { min: 0, max: 63, default: 30, step: 1 },
        gop: { min: 0, default: 120, step: 1 },
        pix_fmt: ['yuv420p', 'yuv420p10le', 'yuv422p', 'yuv422p10le', 'yuv444p', 'yuv444p10le'],
        quality: ['good', 'best', 'realtime'],
        requires: [],
        conflicts: ['-svtav1-params', '-x264-params', '-x265-params']
      }
    },
    { 
      value: 'libvpx', 
      label: 'VP8', 
      description: 'libvpx - кодек VP8',
      supportedParams: {
        preset: { min: 0, max: 16, default: 4, step: 1 },
        crf: { min: 0, max: 63, default: 10, step: 1 },
        gop: { min: 0, default: 120, step: 1 },
        pix_fmt: ['yuv420p', 'yuv444p'],
        requires: [],
        conflicts: ['-svtav1-params', '-x264-params']
      }
    },
    // Аппаратные кодеки
    { 
      value: 'h264_nvenc', 
      label: 'H.264 NVENC', 
      description: 'Аппаратное кодирование NVIDIA',
      supportedParams: {
        preset: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'],
        cq: { min: 0, max: 51, default: 23, step: 1 },
        gop: { min: 0, default: 60, step: 1 },
        pix_fmt: ['yuv420p', 'nv12', 'p010le'],
        profile: ['baseline', 'main', 'high', 'high444p'],
        level: ['auto', '1.0', '1.1', '1.2', '1.3', '2.0', '2.1', '2.2', '3.0', '3.1', '3.2', '4.0', '4.1', '4.2', '5.0', '5.1', '5.2'],
        requires: ['-hwaccel cuda'],
        conflicts: ['-svtav1-params', '-vp9_params', '-crf']
      }
    },
    // ... аналогично для других аппаратных кодеков
  ],

  // Аудиокодеки
  audioCodecs: [
    { value: 'a copy', label: 'Копировать (copy)', description: 'Копировать оригинальный поток' },
    { value: 'aac', label: 'AAC', description: 'Advanced Audio Coding', bitrate: '128k' },
    { value: 'libmp3lame', label: 'MP3 (libmp3lame)', description: 'MP3 кодирование', bitrate: '192k' },
    { value: 'libopus', label: 'Opus (libopus)', description: 'Современный кодек Opus', bitrate: '96k' },
    { value: 'flac', label: 'FLAC', description: 'Free Lossless Audio Codec' },
    { value: 'ac3', label: 'AC-3', description: 'Dolby Digital', bitrate: '448k' },
    { value: 'libvorbis', label: 'Vorbis (libvorbis)', description: 'Кодек Vorbis', bitrate: '128k' },
  ],

  // Пиксельные форматы
  pixelFormats: [
    { value: 'yuv420p', label: 'yuv420p (8-bit 4:2:0)', supportedCodecs: ['libsvtav1', 'libaom-av1', 'libx264', 'libx265', 'libvpx-vp9', 'libvpx'] },
    { value: 'yuv420p10le', label: 'yuv420p10le (10-bit 4:2:0)', supportedCodecs: ['libsvtav1', 'libaom-av1', 'libx265', 'libvpx-vp9'] },
    { value: 'yuv422p', label: 'yuv422p (8-bit 4:2:2)', supportedCodecs: ['libaom-av1', 'libx264', 'libx265', 'libvpx-vp9'] },
    { value: 'yuv422p10le', label: 'yuv422p10le (10-bit 4:2:2)', supportedCodecs: ['libaom-av1', 'libx265', 'libvpx-vp9'] },
    { value: 'yuv444p', label: 'yuv444p (8-bit 4:4:4)', supportedCodecs: ['libaom-av1', 'libx264', 'libx265', 'libvpx-vp9', 'libvpx'] },
    { value: 'yuv444p10le', label: 'yuv444p10le (10-bit 4:4:4)', supportedCodecs: ['libaom-av1', 'libx265', 'libvpx-vp9'] },
  ],

  // Общие параметры с информацией о совместимости
  commonParams: [
    { 
      param: '-movflags +faststart', 
      label: 'Faststart для веб',
      description: 'Перемещает метаданные в начало файла для быстрого старта в браузере',
      compatibleCodecs: ['libx264', 'libx265', 'libsvtav1', 'libaom-av1'],
      conflicts: [],
      category: 'container'
    },
    { 
      param: '-profile:v high -level:v 4.1', 
      label: 'Профиль H.264 High',
      description: 'Устанавливает профиль и уровень для совместимости с устройствами',
      compatibleCodecs: ['libx264', 'h264_nvenc', 'h264_qsv', 'h264_amf'],
      conflicts: ['-profile:v main', '-profile:v baseline'],
      category: 'video'
    },
    { 
      param: '-color_range tv -color_space bt709 -color_primaries bt709 -color_trc bt709', 
      label: 'Цветовые метаданные',
      description: 'Устанавливает правильные цветовые метаданные для совместимости',
      compatibleCodecs: ['libx264', 'libx265', 'libsvtav1', 'libaom-av1'],
      conflicts: [],
      category: 'video'
    },
    { 
      param: '-threads 4', 
      label: 'Многопоточность',
      description: 'Количество потоков для кодирования',
      compatibleCodecs: [], // Все кодеки
      conflicts: [],
      category: 'performance'
    },
    { 
      param: '-x264-params keyint=60:min-keyint=30:scenecut=40', 
      label: 'Параметры x264',
      description: 'Специфичные параметры для x264 кодека',
      compatibleCodecs: ['libx264'],
      conflicts: ['-svtav1-params', '-vp9_params'],
      category: 'codec_specific'
    },
    { 
      param: '-tile-columns 2 -frame-parallel 1 -threads 4', 
      label: 'Параметры VP9',
      description: 'Оптимизация для VP9 кодека',
      compatibleCodecs: ['libvpx-vp9'],
      conflicts: ['-svtav1-params', '-x264-params'],
      category: 'codec_specific'
    },
  ],

  // Конфликтующие группы параметров
  conflictGroups: [
    {
      name: 'rate_control',
      params: ['-crf', '-qp', '-b:v', '-vbr'],
      message: 'Можно использовать только один метод контроля битрейта'
    },
    {
      name: 'svtav1_exclusive',
      params: ['-svtav1-params'],
      message: 'Параметры SVT-AV1 должны быть объединены в один флаг'
    }
  ]
};

const subtitleCodecOptions = [
  { value: 's copy', label: 'Копировать (copy)', description: 'Копировать оригинальные субтитры без изменений' },
  { value: 'mov_text', label: 'MOV Text', description: 'Субтитры для контейнеров MP4/MOV' },
  { value: 'srt', label: 'SRT', description: 'SubRip Text - простой текстовый формат субтитров' },
  { value: 'ass', label: 'ASS', description: 'Advanced SubStation Alpha - форматированные субтитры' },
  { value: 'webvtt', label: 'WebVTT', description: 'Web Video Text Tracks - для HTML5 видео' },
  { value: 'ssa', label: 'SSA', description: 'SubStation Alpha - устаревший формат' },
  { value: 'dvbsub', label: 'DVB Subtitle', description: 'Субтитры для цифрового телевидения' },
  { value: 'dvdsub', label: 'DVD Subtitle', description: 'Субтитры для DVD' },
];

const CreatePresetModal = ({ 
  isOpen, 
  onClose, 
  onCreated,
  onUpdated,
  preset = null 
}) => {
  const [formData, setFormData] = useState({
    category_id: 1,
    name: '',
    video_codec: 'libsvtav1',
    preset: 6,
    crf: 28,
    gop: 48,
    pix_fmt: 'yuv420p',
    svtav1_params: 'tune=0',
    film_grain: 0,
    audio_codec: 'a copy',
    include_video: true,
    include_audio: true,
    include_subtitles: true,
    include_chapters: true,
    subtitle_codec: 's copy',
  });
  
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [additionalParams, setAdditionalParams] = useState([]);
  const [newParam, setNewParam] = useState('');
  const [compatibilityWarnings, setCompatibilityWarnings] = useState([]);
  const [validationErrors, setValidationErrors] = useState({});
  const [openPix, setOpenPix] = useState(false)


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

  const currentVideoCodecConfig = useMemo(() => {
    return FFMPEG_COMPATIBILITY_CONFIG.videoCodecs.find(
      codec => codec.value === formData.video_codec
    ) || FFMPEG_COMPATIBILITY_CONFIG.videoCodecs[0];
  }, [formData.video_codec]);

  const filteredPixelFormats = useMemo(() => {
    return FFMPEG_COMPATIBILITY_CONFIG.pixelFormats.filter(
      fmt => fmt.supportedCodecs.includes(formData.video_codec)
    );
  }, [formData.video_codec]);

  const filteredCommonParams = useMemo(() => {
    return FFMPEG_COMPATIBILITY_CONFIG.commonParams.filter(
      param => param.compatibleCodecs.length === 0 || 
               param.compatibleCodecs.includes(formData.video_codec)
    );
  }, [formData.video_codec]);

  const checkCompatibility = useMemo(() => {
    const warnings = [];
    const errors = {};

    if (!filteredPixelFormats.some(fmt => fmt.value === formData.pix_fmt)) {
      warnings.push({
        type: 'warning',
        message: `Пиксельный формат ${formData.pix_fmt} может не поддерживаться кодеком ${formData.video_codec}`,
        field: 'pix_fmt'
      });
    }

    const codecConfig = currentVideoCodecConfig.supportedParams;
    if (codecConfig.preset && Array.isArray(codecConfig.preset)) {
      if (!codecConfig.preset.includes(formData.preset.toString())) {
        warnings.push({
          type: 'warning',
          message: `Preset "${formData.preset}" не является стандартным для ${formData.video_codec}`,
          field: 'preset'
        });
      }
    } else if (codecConfig.preset && codecConfig.preset.min !== undefined) {
      const presetNum = parseInt(formData.preset);
      if (presetNum < codecConfig.preset.min || presetNum > codecConfig.preset.max) {
        errors.preset = `Preset должен быть в диапазоне ${codecConfig.preset.min}-${codecConfig.preset.max}`;
      }
    }

    if (codecConfig.crf && codecConfig.crf.min !== undefined) {
      const crfNum = parseInt(formData.crf);
      if (crfNum < codecConfig.crf.min || crfNum > codecConfig.crf.max) {
        errors.crf = `CRF должен быть в диапазоне ${codecConfig.crf.min}-${codecConfig.crf.max}`;
      }
    }

    const addedParams = additionalParams.map(p => p.param);
    const conflictGroups = FFMPEG_COMPATIBILITY_CONFIG.conflictGroups;
    
    conflictGroups.forEach(group => {
      const foundParams = group.params.filter(param => 
        addedParams.some(added => added.includes(param))
      );
      
      if (foundParams.length > 1) {
        warnings.push({
          type: 'error',
          message: `${group.message}: ${foundParams.join(', ')}`,
          field: 'additional_params'
        });
      }
    });

    if (currentVideoCodecConfig.supportedParams.conflicts) {
      const codecConflicts = currentVideoCodecConfig.supportedParams.conflicts;
      const conflictingParams = addedParams.filter(param =>
        codecConflicts.some(conflict => param.includes(conflict))
      );
      
      if (conflictingParams.length > 0) {
        warnings.push({
          type: 'error',
          message: `Параметры не совместимы с ${formData.video_codec}: ${conflictingParams.join(', ')}`,
          field: 'additional_params'
        });
      }
    }

    setCompatibilityWarnings(warnings);
    setValidationErrors(errors);

    return { warnings, errors, isValid: Object.keys(errors).length === 0 };
  }, [formData, additionalParams, currentVideoCodecConfig, filteredPixelFormats]);

  useEffect(() => {
    if (isOpen) {
      loadCategories();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && preset) {
      try {
        let paramsArray = [];
        if (preset.additional_params) {
          try {
            const parsed = JSON.parse(preset.additional_params);
            if (Array.isArray(parsed)) {
              paramsArray = parsed.map(param => ({ param, source: 'existing' }));
            }
          } catch (parseError) {
            console.warn('Не удалось распарсить additional_params:', parseError);
          }
        }
        
        let svtav1Params = 'tune=0';
        if (preset.svtav1_tune) {
          const match = preset.svtav1_tune.match(/tune=(\d+)/);
          if (match) {
            svtav1Params = `tune=${match[1]}`;
            if (preset.film_grain > 0) {
              svtav1Params += `:film-grain=${preset.film_grain}`;
            }
          }
        }
        
        setFormData({
          category_id: preset.category_id || 1,
          name: preset.name || '',
          video_codec: preset.video_codec || 'libsvtav1',
          preset: preset.preset || 6,
          crf: preset.crf || 28,
          gop: preset.gop || 48,
          pix_fmt: preset.pix_fmt || 'yuv420p',
          svtav1_params: svtav1Params,
          film_grain: preset.film_grain || 0,
          audio_codec: preset.audio_codec || 'a copy',
          include_video: preset.include_video !== false,
          include_audio: preset.include_audio !== false,
          include_subtitles: preset.include_subtitles !== false,
          include_chapters: preset.include_chapters !== false,
          subtitle_codec: preset.subtitle_codec || 's copy',
        });
        
        setAdditionalParams(paramsArray);
      } catch (err) {
        console.error('Error parsing preset data:', err);
        setError('Ошибка загрузки данных пресета');
      }
    } else if (isOpen && !preset) {
      setFormData({
        category_id: 1,
        name: '',
        video_codec: 'libsvtav1',
        preset: 6,
        crf: 28,
        gop: 48,
        pix_fmt: 'yuv420p',
        svtav1_params: 'tune=0',
        film_grain: 0,
        audio_codec: 'a copy',
        include_video: true,
        include_audio: true,
        include_subtitles: true,
        include_chapters: true,
        subtitle_codec: 's copy',
      });
      setAdditionalParams([]);
      setCompatibilityWarnings([]);
      setValidationErrors({});
    }
  }, [isOpen, preset]);

  const loadCategories = async () => {
    try {
      const data = await fetchCategories();
      setCategories(data || []);
    } catch (err) {
      console.error('Ошибка загрузки категорий:', err);
    }
  };

  const handleAddParam = () => {
    if (newParam.trim()) {
      const paramToAdd = newParam.trim().startsWith('-') 
        ? newParam.trim() 
        : `-${newParam.trim()}`;
      
      if (!additionalParams.some(p => p.param === paramToAdd)) {
        setAdditionalParams([...additionalParams, { 
          param: paramToAdd, 
          source: 'manual' 
        }]);
      }
      setNewParam('');
    }
  };

  const handleRemoveParam = (index) => {
    setAdditionalParams(additionalParams.filter((_, i) => i !== index));
  };

  const handleAddCommonParam = (paramObj) => {
    if (!additionalParams.some(p => p.param === paramObj.param)) {
      setAdditionalParams([...additionalParams, { 
        param: paramObj.param, 
        source: 'common',
        label: paramObj.label,
        description: paramObj.description
      }]);
    }
  };
const handleSubmit = async (e) => {
  e.preventDefault();
  
  if (!formData.name.trim()) {
    setError('Введите название пресета');
    return;
  }

  if (!checkCompatibility.isValid) {
    setError('Исправьте ошибки валидации перед сохранением');
    return;
  }

  setLoading(true);
  setError('');

  try {
    // Подготавливаем additional_params как МАССИВ строк
    const additionalParamsArray = additionalParams
      .map(p => p.param)
      .filter(param => param && param.trim());
    
    // Формируем svtav1_tune
    let svtav1_tune = null;
    if (formData.video_codec === 'libsvtav1' && formData.svtav1_params) {
      const params = formData.svtav1_params.split(':');
      const tuneParam = params.find(p => p.startsWith('tune='));
      if (tuneParam) {
        const tuneValue = tuneParam.split('=')[1];
        svtav1_tune = `-svtav1-params tune=${tuneValue}`;
        // Добавляем film-grain если указан
        if (formData.film_grain > 0) {
          svtav1_tune += `:film-grain=${formData.film_grain}`;
        }
      }
    }

    const presetData = {
      category_id: formData.category_id,
      name: formData.name.trim(),
      video_codec: formData.include_video ? formData.video_codec : null,
      preset: formData.include_video 
        ? (formData.video_codec.includes('libx') 
           ? formData.preset 
           : Number(formData.preset))
        : null,
      crf: formData.include_video ? Number(formData.crf) : null,
      gop: formData.include_video ? Number(formData.gop) : null,
      pix_fmt: formData.include_video ? formData.pix_fmt : null,
      svtav1_tune: svtav1_tune,
      film_grain: formData.include_video && formData.video_codec === 'libsvtav1' 
        ? Number(formData.film_grain) 
        : 0,
      audio_codec: formData.include_audio ? formData.audio_codec : null,
      include_video: formData.include_video,
      include_audio: formData.include_audio,
      include_subtitles: formData.include_subtitles,
      include_chapters: formData.include_chapters,
      subtitle_codec: formData.include_subtitles ? formData.subtitle_codec : null,
      // Отправляем как МАССИВ, а не строку
      additional_params: additionalParamsArray.length > 0 
        ? additionalParamsArray 
        : null
    };

    console.log('Отправляемые данные:', presetData); 
    
    if (preset) {
      await updatePreset(preset.id, presetData);
      onUpdated?.();
      onClose();
    } else {
      await createPreset(presetData);
      onCreated?.();
      onClose();
    }
  } catch (err) {
    const errorMessage = err?.response?.data?.message || err.message || 
      `Не удалось ${preset ? 'обновить' : 'создать'} пресет`;
    setError(errorMessage);
    console.error('Ошибка сохранения пресета:', err);
    if (err.response) {
      console.error('Ответ сервера:', err.response.data);
    }
  } finally {
    setLoading(false);
  }
};
useEffect(() => {
  const handleEscape = (e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  document.addEventListener('keydown', handleEscape);
  return () => document.removeEventListener('keydown', handleEscape);
}, [onClose]);
  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

 const generateCommandPreview = () => {
  let command = 'ffmpeg -i input.mp4 ';
  
  if (formData.include_video) {
    command += `-c:v ${formData.video_codec} `;
    
    if (formData.video_codec.includes('libx')) {
      command += `-preset ${formData.preset} `;
    } else {
      command += `-preset ${formData.preset} `;
    }
    
    command += `-crf ${formData.crf} `;
    command += `-g ${formData.gop} `;
    command += `-pix_fmt ${formData.pix_fmt} `;
    
    if (formData.video_codec === 'libsvtav1' && formData.svtav1_params) {
      command += `-svtav1-params ${formData.svtav1_params} `;
      if (formData.film_grain > 0) {
        command = command.replace(/-svtav1-params [^ ]+/, `-svtav1-params ${formData.svtav1_params}:film-grain=${formData.film_grain}`);
      }
    }
  } else {
    command += '-vn ';
  }
  
  if (formData.include_audio) {
    command += `-c:a ${formData.audio_codec} `;
  } else {
    command += '-an ';
  }
  
  if (formData.include_subtitles) {
    command += `-c:s ${formData.subtitle_codec} `;
  } else {
    command += '-sn ';
  }
  
  if (additionalParams.length > 0) {
    command += additionalParams.map(p => p.param).join(' ') + ' ';
  }
  
  command += 'output.mp4';
  return command;
};

  if (!isOpen) return null;

  const isEditMode = !!preset;
  const title = isEditMode ? `Редактирование пресета: ${preset?.name}` : 'Создание нового пресета FFmpeg';
  const submitButtonText = isEditMode 
    ? (loading ? 'Сохранение...' : 'Сохранить изменения') 
    : (loading ? 'Создание...' : 'Создать пресет');

  const commandPreview = generateCommandPreview();

  return (
    <>
       
      <div className="modal show d-block" tabIndex="-1" style={{ zIndex: 1050 }}onClick={(e) => e.preventDefault()}>
        <div className="modal-dialog modal-xl">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{title}</h5>
              <button type="button" className="btn-close" onClick={onClose}></button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body p-4">
                {error && (
                  <Box sx={{ mb: 3 }}>
                    <Alert severity="error" onClose={() => setError('')}>
                      {error}
                    </Alert>
                  </Box>
                )}

                {compatibilityWarnings.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    {compatibilityWarnings.map((warning, idx) => (
                      <Alert 
                        key={idx}
                        severity={warning.type === 'error' ? 'error' : 'warning'}
                        sx={{ mb: 1 }}
                        icon={warning.type === 'error' ? <ErrorIcon /> : <WarningIcon />}
                      >
                        {warning.message}
                      </Alert>
                    ))}
                  </Box>
                )}

                <Paper className="p-3 mb-4">
                  <Typography variant="h6" gutterBottom color="primary" className="mb-3">
                    Основная информация
                  </Typography>
                  
                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-6">
                      <FormControl fullWidth>
                        <InputLabel>Категория *</InputLabel>
                        <Select
                          value={formData.category_id}
                          onChange={(e) => handleChange('category_id', e.target.value)}
                          label="Категория *"
                          required
                        >
                          {categories.map((cat) => (
                            <MenuItem key={cat.id} value={cat.id}>
                              {cat.name}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      
                    </div>
                    <div className="col-12 col-md-6">
                      <TextField
                        fullWidth
                        label="Название пресета *"
                        value={formData.name}
                        onChange={(e) => handleChange('name', e.target.value)}
                        placeholder="Например: AV1 High Quality"
                        required
                        error={!!validationErrors.name}
                      />
                    </div>
                  </div>

                  <div className="row g-2 mt-3">
                    {['video', 'audio', 'subtitles', 'chapters'].map((type) => (
                      <div key={type} className="col-6 col-sm-3">
                        <FormControlLabel
                          control={
                            <Switch
                              checked={formData[`include_${type}`]}
                              onChange={(e) => handleChange(`include_${type}`, e.target.checked)}
                            />
                          }
                          label={
                            type === 'video' ? 'Видео' :
                            type === 'audio' ? 'Аудио' :
                            type === 'subtitles' ? 'Субтитры' : 'Главы'
                          }
                        />
                      </div>
                    ))}
                  </div>

                  <div className="mt-4">
                    <Typography variant="subtitle2" gutterBottom className="d-flex align-items-center gap-2">
                      <CodeIcon fontSize="small" />
                      Предварительный просмотр команды
                    </Typography>
                    <div className="p-2 bg-dark text-light rounded" style={{ 
                      fontFamily: 'monospace',
                      fontSize: '0.75rem',
                      overflow: 'auto',
                      maxHeight: '100px'
                    }}>
                      {commandPreview}
                    </div>
                  </div>
                </Paper>

                {formData.include_video && (
                  <Paper className="p-3 mb-4">
                    <Typography variant="h6" gutterBottom color="primary" className="mb-3">
                      Настройки видео
                      <Tooltip title={currentVideoCodecConfig.description}>
                        <IconButton size="small" sx={{ ml: 1 }}>
                          <InfoIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Typography>
                    
                    <div className="row g-3 mb-3">
                      <div className="col-12 col-lg-6">
                        <FormControl fullWidth>
                          <InputLabel>Видео кодек *</InputLabel>
                          <Select
                            value={formData.video_codec}
                            onChange={(e) => handleChange('video_codec', e.target.value)}
                            label="Видео кодек *"
                            required
                          >
                            {FFMPEG_COMPATIBILITY_CONFIG.videoCodecs.map((codec) => (
                              <MenuItem key={codec.value} value={codec.value}>
                                <div>
                                  <div>{codec.label}</div>
                                  <small className="text-muted d-block">{codec.description}</small>
                                </div>
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </div>
                      
                      <div className="col-12 col-md-6 col-lg-3">
                        {currentVideoCodecConfig.supportedParams.preset && 
                         Array.isArray(currentVideoCodecConfig.supportedParams.preset) ? (
                          <FormControl fullWidth>
                            <InputLabel>Preset</InputLabel>
                            <Select
                              value={formData.preset}
                              onChange={(e) => handleChange('preset', e.target.value)}
                              label="Preset"
                            >
                              {currentVideoCodecConfig.supportedParams.preset.map((presetValue) => (
                                <MenuItem key={presetValue} value={presetValue}>
                                  {presetValue}
                                </MenuItem>
                              ))}
                            </Select>
                            <FormHelperText>
                              {validationErrors.preset || "Скорость кодирования"}
                            </FormHelperText>
                          </FormControl>
                        ) : (
                          <TextField
                            fullWidth
                            label="Preset"
                            type="number"
                            value={formData.preset}
                            onChange={(e) => handleChange('preset', e.target.value)}
                            helperText={validationErrors.preset || "Меньше = лучше качество"}
                            error={!!validationErrors.preset}
                            InputProps={{ 
                              inputProps: { 
                                min: currentVideoCodecConfig.supportedParams.preset?.min || 0,
                                max: currentVideoCodecConfig.supportedParams.preset?.max || 13,
                                step: currentVideoCodecConfig.supportedParams.preset?.step || 1
                              } 
                            }}
                          />
                        )}
                      </div>
                      
                      <div className="col-12 col-md-6 col-lg-3">
                        <TextField
                          fullWidth
                          label="CRF"
                          type="number"
                          value={formData.crf}
                          onChange={(e) => handleChange('crf', e.target.value)}
                          helperText={validationErrors.crf || "0-63 (меньше = лучше качество)"}
                          error={!!validationErrors.crf}
                          InputProps={{ 
                            inputProps: { 
                              min: currentVideoCodecConfig.supportedParams.crf?.min || 0,
                              max: currentVideoCodecConfig.supportedParams.crf?.max || 63,
                              step: currentVideoCodecConfig.supportedParams.crf?.step || 1
                            } 
                          }}
                        />
                      </div>
                    </div>

                    <div className="row g-3 mb-3">
                      <div className="col-12 col-md-6">
                        <TextField
                          fullWidth
                          label="GOP (кадров)"
                          type="number"
                          value={formData.gop}
                          onChange={(e) => handleChange('gop', e.target.value)}
                          helperText="Интервал между ключевыми кадрами"
                          InputProps={{ inputProps: { min: 0 } }}
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <FormControl fullWidth>
  <InputLabel>Pixel Format *</InputLabel>
  <Select
    value={formData.pix_fmt}
    onChange={(e) => handleChange('pix_fmt', e.target.value)}
    label="Pixel Format *"
    required
    renderValue={(selected) => {
      const selectedFormat = filteredPixelFormats.find(fmt => fmt.value === selected);
      return selectedFormat ? selectedFormat.label : selected;
    }}
  >
    {filteredPixelFormats.map((fmt) => (
      <MenuItem 
        key={fmt.value} 
        value={fmt.value}
        disabled={!fmt.supportedCodecs.includes(formData.video_codec)}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
          <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
            {fmt.label}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
            Поддерживается: {fmt.supportedCodecs.join(', ')}
          </Typography>
          {!fmt.supportedCodecs.includes(formData.video_codec) && (
            <Typography variant="caption" color="error.main" sx={{ mt: 0.5, fontStyle: 'italic' }}>
              Не совместимо с {formData.video_codec}
            </Typography>
          )}
        </Box>
      </MenuItem>
    ))}
  </Select>
</FormControl>
                      </div>
                    </div>

                    {formData.video_codec === 'libsvtav1' && (
                      <div className="row g-3">
                        <div className="col-12 col-md-6">
                          <TextField
                            fullWidth
                            label="SVT-AV1 параметры"
                            value={formData.svtav1_params}
                            onChange={(e) => handleChange('svtav1_params', e.target.value)}
                            helperText="Например: tune=0:film-grain=8"
                            placeholder="tune=0"
                          />
                        </div>
                        <div className="col-12 col-md-6">
                          <TextField
                            fullWidth
                            label="Film Grain"
                            type="number"
                            value={formData.film_grain}
                            onChange={(e) => handleChange('film_grain', e.target.value)}
                            helperText="Уровень шума пленки (0-50)"
                            InputProps={{ inputProps: { min: 0, max: 50 } }}
                          />
                        </div>
                      </div>
                    )}
                  </Paper>
                )}

                {(formData.include_audio || formData.include_subtitles) && (
                  <Paper className="p-3 mb-4">
                    <Typography variant="h6" gutterBottom color="primary" className="mb-3">
                      Настройки аудио и субтитров
                    </Typography>
                    
                    <div className="row g-3">
                     {formData.include_audio && (
  <div className="col-12 col-md-6">
    <FormControl fullWidth>
      <InputLabel>Аудио кодек</InputLabel>
      <Select
        value={formData.audio_codec || 
               (FFMPEG_COMPATIBILITY_CONFIG.audioCodecs.length > 0 
                ? FFMPEG_COMPATIBILITY_CONFIG.audioCodecs[0].value 
                : '')}
        onChange={(e) => handleChange('audio_codec', e.target.value)}
        label="Аудио кодек"
      >
        {FFMPEG_COMPATIBILITY_CONFIG.audioCodecs.map((codec) => (
          <MenuItem key={codec.value} value={codec.value}>
            <div>
              <div>{codec.label}</div>
              <small className="text-muted d-block">{codec.description}</small>
            </div>
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  </div>
)}
                      


{formData.include_subtitles && (
  <div className="col-12 col-md-6">
    <FormControl fullWidth>
      <InputLabel>Кодек субтитров</InputLabel>
      <Select
        value={formData.subtitle_codec}
        onChange={(e) => handleChange('subtitle_codec', e.target.value)}
        label="Кодек субтитров"
      >
        <MenuItem value="s copy">
          <Box sx={{ display: 'flex', flexDirection: 'column', py: 0.5 }}>
            <Typography variant="body2" noWrap>
              Копировать (copy)
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              Копировать оригинальные субтитры
            </Typography>
          </Box>
        </MenuItem>
        <MenuItem value="mov_text">
          <Box sx={{ display: 'flex', flexDirection: 'column', py: 0.5 }}>
            <Typography variant="body2" noWrap>
              MOV Text
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              Субтитры для MP4/MOV
            </Typography>
          </Box>
        </MenuItem>
        <MenuItem value="srt">
          <Box sx={{ display: 'flex', flexDirection: 'column', py: 0.5 }}>
            <Typography variant="body2" noWrap>
              SRT
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              Субтитры SubRip
            </Typography>
          </Box>
        </MenuItem>
        <MenuItem value="ass">
          <Box sx={{ display: 'flex', flexDirection: 'column', py: 0.5 }}>
            <Typography variant="body2" noWrap>
              ASS
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              Advanced SubStation Alpha
            </Typography>
          </Box>
        </MenuItem>
      </Select>
    </FormControl>
  </div>
)}
                    </div>
                  </Paper>
                )}

                <Paper className="p-3 mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <Typography variant="h6" gutterBottom color="primary" className="mb-0">
                      Дополнительные параметры FFmpeg
                      <Chip 
                        size="small" 
                        label={`${additionalParams.length} добавлено`} 
                        color="info" 
                        variant="outlined"
                        sx={{ ml: 2 }}
                      />
                    </Typography>
                    <Button
                      size="small"
                      onClick={() => setShowAdvanced(!showAdvanced)}
                      startIcon={showAdvanced ? <RemoveIcon /> : <AddIcon />}
                    >
                      {showAdvanced ? 'Скрыть' : 'Показать'}
                    </Button>
                  </div>

                  <Collapse in={showAdvanced}>
                    <div>
                      <div className="row g-2 mb-3">
                        <div className="col-12 col-sm-9">
                          <TextField
                            fullWidth
                            label="Новый параметр FFmpeg"
                            value={newParam}
                            onChange={(e) => setNewParam(e.target.value)}
                            placeholder="Например: -movflags +faststart"
                            size="small"
                            helperText="Введите параметр в формате FFmpeg (-ключ значение)"
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddParam();
                              }
                            }}
                            error={compatibilityWarnings.some(w => w.field === 'additional_params')}
                          />
                        </div>
                        <div className="col-12 col-sm-3">
                          <Button
                            fullWidth
                            variant="contained"
                            onClick={handleAddParam}
                            disabled={!newParam.trim()}
                            className="h-20 p-2"
                            startIcon={<AddIcon />}
                          >
                            Добавить
                          </Button>
                        </div>
                      </div>

                      <Typography variant="subtitle2" gutterBottom className="mt-3">
                        Рекомендуемые параметры для {formData.video_codec}:
                      </Typography>
                      <div className="d-flex flex-wrap gap-2 mb-3">
                        {filteredCommonParams.map((paramObj, index) => (
                          <Tooltip 
                            key={index}
                            title={
                              <div>
                                <div>{paramObj.description}</div>
                                <div><small>Совместим с: {paramObj.compatibleCodecs.join(', ') || 'все'}</small></div>
                              </div>
                            }
                            arrow
                          >
                            <Chip
                              label={paramObj.label}
                              onClick={() => handleAddCommonParam(paramObj)}
                              size="small"
                              variant="outlined"
                              color="success"
                              sx={{ cursor: 'pointer' }}
                              icon={<CheckCircleIcon fontSize="small" />}
                            />
                          </Tooltip>
                        ))}
                      </div>

                      {additionalParams.length > 0 ? (
                        <div>
                          <Typography variant="subtitle2" gutterBottom>
                            Добавленные параметры:
                          </Typography>
                          <div className="d-flex flex-wrap gap-2">
                            {additionalParams.map((paramObj, index) => (
                              <Tooltip 
                                key={index}
                                title={paramObj.description || paramObj.param}
                                arrow
                              >
                                <Chip
                                  label={paramObj.label || paramObj.param}
                                  onDelete={() => handleRemoveParam(index)}
                                  color="primary"
                                  variant="filled"
                                  deleteIcon={<CloseIcon />}
                                />
                              </Tooltip>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <Typography variant="body2" color="text.secondary" className="mt-2">
                          Нет добавленных параметров. Используйте рекомендуемые или добавьте свои.
                        </Typography>
                      )}

                      <Divider sx={{ my: 2 }} />

                     <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mt: 1 }}>
  <InfoIcon fontSize="small" sx={{ mt: 0.25 }} />
  <Box>
    <Typography variant="caption" color="text.secondary" display="block">
      Параметры будут сохранены как JSON массив строк
    </Typography>
    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
      Не действует проверка на совместимость параметров.
    </Typography>
    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
      Сверяйтесь с документацией.
    </Typography>
  </Box>
</Box>
                    </div>
                  </Collapse>
                </Paper>

                <Paper className="p-3 mb-4">
                  <Typography variant="h6" gutterBottom color="primary" className="mb-3">
                    Быстрые пресеты
                  </Typography>
                  
                  <div className="d-flex flex-wrap gap-2">
                    <Chip
                      label="AV1 Fast"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          video_codec: 'libsvtav1',
                          preset: 6,
                          crf: 28,
                          gop: 48,
                          pix_fmt: 'yuv420p',
                          film_grain: 0,
                          svtav1_params: 'tune=0',
                          name: 'AV1 Fast',
                        });
                        setAdditionalParams([]);
                      }}
                      color="primary"
                      variant="outlined"
                    />
                    <Chip
                      label="AV1 High Quality"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          video_codec: 'libsvtav1',
                          preset: 2,
                          crf: 25,
                          gop: 24,
                          pix_fmt: 'yuv420p10le',
                          film_grain: 8,
                          svtav1_params: 'tune=0:film-grain=8',
                          name: 'AV1 High Quality',
                        });
                        setAdditionalParams([{ param: '-movflags +faststart', source: 'preset' }]);
                      }}
                      color="primary"
                      variant="outlined"
                    />
                    <Chip
                      label="H.264 Compatible"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          video_codec: 'libx264',
                          preset: 'medium',
                          crf: 23,
                          gop: 60,
                          pix_fmt: 'yuv420p',
                          name: 'H.264 Compatible',
                        });
                        setAdditionalParams([
                          { param: '-movflags +faststart', source: 'preset', label: 'Faststart для веб' },
                          { param: '-profile:v high -level:v 4.1', source: 'preset', label: 'Профиль H.264' }
                        ]);
                      }}
                      color="warning"
                      variant="outlined"
                    />
                  </div>
                </Paper>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={onClose}>
                  Отмена
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  disabled={loading || !formData.name.trim() || !checkCompatibility.isValid}
                >
                  {submitButtonText}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div 
        className="modal-backdrop show" 
        onClick={onClose}
        style={{ 
          position: 'fixed',
          top: 0,
          left: 0,
          zIndex: 1040,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.5)'
        }}
      ></div>
    </>
  );
};

export default CreatePresetModal;