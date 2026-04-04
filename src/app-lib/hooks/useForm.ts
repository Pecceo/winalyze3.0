import { useState, useCallback } from 'react';

interface ValidationRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  custom?: (value: string) => string | null;
}

interface FormField {
  value: string;
  error: string | null;
  touched: boolean;
}

interface FormConfig {
  [key: string]: {
    initialValue?: string;
    validation?: ValidationRule;
  };
}

interface UseFormOptions {
  onSubmit?: (values: Record<string, string>) => Promise<void> | void;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
}

export function useForm(config: FormConfig, options: UseFormOptions = {}) {
  const { onSubmit, validateOnChange = false, validateOnBlur = true } = options;

  // Initialize form state
  const initialState = Object.keys(config).reduce(
    (acc, key) => {
      acc[key] = {
        value: config[key].initialValue || '',
        error: null,
        touched: false,
      };
      return acc;
    },
    {} as Record<string, FormField>,
  );

  const [fields, setFields] = useState<Record<string, FormField>>(initialState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Validation function
  const validateField = useCallback(
    (fieldName: string, value: string): string | null => {
      const validation = config[fieldName]?.validation;
      if (!validation) return null;

      if (validation.required && !value.trim()) {
        return 'Questo campo è obbligatorio';
      }

      if (validation.minLength && value.length < validation.minLength) {
        return `Minimo ${validation.minLength} caratteri`;
      }

      if (validation.maxLength && value.length > validation.maxLength) {
        return `Massimo ${validation.maxLength} caratteri`;
      }

      if (validation.pattern && !validation.pattern.test(value)) {
        return 'Formato non valido';
      }

      if (validation.custom) {
        return validation.custom(value);
      }

      return null;
    },
    [config],
  );

  // Set field value
  const setFieldValue = useCallback(
    (fieldName: string, value: string) => {
      setSubmitError(null);
      setFields((prev) => ({
        ...prev,
        [fieldName]: {
          ...prev[fieldName],
          value,
          error: validateOnChange ? validateField(fieldName, value) : null,
        },
      }));
    },
    [validateField, validateOnChange],
  );

  // Set field touched
  const setFieldTouched = useCallback(
    (fieldName: string, touched: boolean = true) => {
      setFields((prev) => {
        const field = prev[fieldName];
        return {
          ...prev,
          [fieldName]: {
            ...field,
            touched,
            error: touched && validateOnBlur ? validateField(fieldName, field.value) : field.error,
          },
        };
      });
    },
    [validateField, validateOnBlur],
  );

  // Set field error
  const setFieldError = useCallback((fieldName: string, error: string | null) => {
    setFields((prev) => ({
      ...prev,
      [fieldName]: {
        ...prev[fieldName],
        error,
      },
    }));
  }, []);

  // Validate all fields
  const validateForm = useCallback(() => {
    const errors: Record<string, string | null> = {};
    let hasErrors = false;

    Object.keys(config).forEach((fieldName) => {
      const error = validateField(fieldName, fields[fieldName].value);
      errors[fieldName] = error;
      if (error) hasErrors = true;
    });

    setFields((prev) => {
      const newFields = { ...prev };
      Object.keys(errors).forEach((fieldName) => {
        newFields[fieldName] = {
          ...newFields[fieldName],
          error: errors[fieldName],
          touched: true,
        };
      });
      return newFields;
    });

    return !hasErrors;
  }, [config, fields, validateField]);

  // Reset form
  const resetForm = useCallback(() => {
    setFields(initialState);
    setSubmitError(null);
    setIsSubmitting(false);
  }, [initialState]);

  const clearSubmitError = useCallback(() => {
    setSubmitError(null);
  }, []);

  // Handle submit
  const handleSubmit = useCallback(async () => {
    if (!onSubmit) return;

    const isValid = validateForm();
    if (!isValid) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const values = Object.keys(fields).reduce(
        (acc, key) => {
          acc[key] = fields[key].value;
          return acc;
        },
        {} as Record<string, string>,
      );

      await onSubmit(values);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Si è verificato un errore';
      setSubmitError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  }, [fields, onSubmit, validateForm]);

  // Get field props for easy binding
  const getFieldProps = useCallback(
    (fieldName: string) => ({
      value: fields[fieldName]?.value || '',
      onChangeText: (value: string) => setFieldValue(fieldName, value),
      onBlur: () => setFieldTouched(fieldName),
    }),
    [fields, setFieldValue, setFieldTouched],
  );

  // Get form values
  const values = Object.keys(fields).reduce(
    (acc, key) => {
      acc[key] = fields[key].value;
      return acc;
    },
    {} as Record<string, string>,
  );

  // Get form errors
  const errors = Object.keys(fields).reduce(
    (acc, key) => {
      acc[key] = fields[key].error;
      return acc;
    },
    {} as Record<string, string | null>,
  );

  // Check if form is valid
  const isValid = Object.values(fields).every((field) => !field.error);

  // Check if form has been touched
  const isTouched = Object.values(fields).some((field) => field.touched);

  return {
    fields,
    values,
    errors,
    isSubmitting,
    submitError,
    isValid,
    isTouched,
    setFieldValue,
    setFieldTouched,
    setFieldError,
    validateForm,
    resetForm,
    clearSubmitError,
    handleSubmit,
    getFieldProps,
  };
}
