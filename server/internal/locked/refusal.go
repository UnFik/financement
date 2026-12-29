package locked

type Refusal string

const (
	EntryBad         Refusal = "entry_bad"
	WrongCopy        Refusal = "wrong_copy"
	OrderBad         Refusal = "order_bad"
	SignerUnknown    Refusal = "signer_unknown"
	SignatureBad     Refusal = "signature_bad"
	RuleBad          Refusal = "rule_bad"
	CodeSignatureBad Refusal = "code_signature_bad"
	CheckpointBad    Refusal = "checkpoint_bad"

	HeaderBad    Refusal = "header_bad"
	BoxDamaged   Refusal = "box_damaged"
	ListMissing  Refusal = "list_missing"
	ListFork     Refusal = "list_fork"
	PhoneUnknown Refusal = "phone_unknown"
	KeyWrong     Refusal = "key_wrong"
	NotSigned    Refusal = "not_signed"
	AfterClose   Refusal = "after_close"
	Fork         Refusal = "fork"
)

func (r Refusal) Error() string {
	return string(r)
}
