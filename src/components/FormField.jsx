import PropTypes from "prop-types";

export default function FormField({
  id,
  label,
  placeholder,
  value,
  required,
  onChange,
  onKeyDown,
  onPaste,
  type,
  error
}) {
  return (
    <div className={`field-group ${error ? "is-error" : ""}`}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="field-input"
        placeholder={placeholder}
        value={value}
        required={required}
        autoComplete="off"
        type={type}
        onChange={onChange}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
      />
      {error ? <span className="field-error">{error}</span> : null}
    </div>
  );
}

FormField.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  placeholder: PropTypes.string,
  value: PropTypes.string.isRequired,
  required: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  onKeyDown: PropTypes.func,
  onPaste: PropTypes.func,
  type: PropTypes.string,
  error: PropTypes.string
};

FormField.defaultProps = {
  placeholder: "",
  required: false,
  onKeyDown: undefined,
  onPaste: undefined,
  type: "text",
  error: ""
};
