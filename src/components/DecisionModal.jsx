import PropTypes from "prop-types";

function Icon({ type }) {
  if (type === "SUCCESS") return <span className="modal-icon-success">✓</span>;
  if (type === "BLOCKED") return <span className="modal-icon">🚫</span>;
  if (type === "VERIFICATION") return <span className="modal-icon">🛑</span>;
  return <span className="modal-icon">⚠️</span>;
}

export default function DecisionModal({
  mode,
  content,
  factors,
  amount,
  riskScore,
  verdict,
  countdown,
  confirmationChecked,
  referenceNumber,
  onClose,
  onPrimary,
  onToggleConfirmation
}) {
  if (!mode || !content) {
    return null;
  }

  const isFriction = mode === "friction";
  const isSuccess = mode === "success";
  const canConfirm = !isFriction || (countdown <= 0 && confirmationChecked);

  return (
    <div className="overlay">
      <dialog className="modal" open>
        <div className="modal-head">
          <Icon type={content.icon} />
          <h2 className="modal-title">{content.title}</h2>
          {!isSuccess && <p className="modal-message">{content.message}</p>}
        </div>

        {(typeof riskScore === "number" || verdict) && (
          <div className="score-pill" aria-live="polite">
            {typeof riskScore === "number" ? <span>Risk score: {riskScore}/100</span> : null}
            {verdict ? <span>Verdict: {verdict}</span> : null}
          </div>
        )}

        {isSuccess ? (
          <p className="modal-message success-text">
            {content.messagePrefix} <strong>{amount}</strong> {content.messageSuffix}
          </p>
        ) : null}

        {!isSuccess && factors.length > 0 ? (
          <div className="factor-box">
            <p className="factor-title">{content.factorsHeading}</p>
            <ul>
              {factors.map((factor) => (
                <li key={factor}>{factor}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {isFriction ? (
          <>
            <p className="countdown">
              {countdown > 0 ? `Please wait: ${countdown}s` : "You may now confirm"}
            </p>
            <label className="confirm-row" htmlFor="confirm-risk">
              <input
                id="confirm-risk"
                type="checkbox"
                checked={confirmationChecked}
                onChange={(event) => onToggleConfirmation(event.target.checked)}
              />
              <span>{content.checkboxLabel}</span>
            </label>
          </>
        ) : null}

        {mode === "block" && referenceNumber ? (
          <div className="reference-box">
            <strong>{content.referenceLabel}</strong>
            <span>{referenceNumber}</span>
          </div>
        ) : null}

        <div className="modal-actions">
          {content.actions.secondary ? (
            <button type="button" className="button button-secondary" onClick={onClose}>
              {content.actions.secondary}
            </button>
          ) : null}
          <button
            type="button"
            className="button button-primary"
            disabled={!canConfirm}
            onClick={onPrimary}
          >
            {content.actions.primary}
          </button>
        </div>
      </dialog>
    </div>
  );
}

Icon.propTypes = {
  type: PropTypes.string.isRequired
};

DecisionModal.propTypes = {
  mode: PropTypes.string,
  content: PropTypes.shape({
    icon: PropTypes.string,
    title: PropTypes.string,
    message: PropTypes.string,
    messagePrefix: PropTypes.string,
    messageSuffix: PropTypes.string,
    factorsHeading: PropTypes.string,
    checkboxLabel: PropTypes.string,
    referenceLabel: PropTypes.string,
    actions: PropTypes.shape({
      primary: PropTypes.string,
      secondary: PropTypes.string
    })
  }),
  factors: PropTypes.arrayOf(PropTypes.string),
  amount: PropTypes.string,
  riskScore: PropTypes.number,
  verdict: PropTypes.string,
  countdown: PropTypes.number,
  confirmationChecked: PropTypes.bool,
  referenceNumber: PropTypes.string,
  onClose: PropTypes.func.isRequired,
  onPrimary: PropTypes.func.isRequired,
  onToggleConfirmation: PropTypes.func.isRequired
};

DecisionModal.defaultProps = {
  mode: null,
  content: null,
  factors: [],
  amount: "",
  riskScore: null,
  verdict: "",
  countdown: 0,
  confirmationChecked: false,
  referenceNumber: ""
};
