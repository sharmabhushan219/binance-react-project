import React, { useEffect } from "react";
import {
  Formik,
  Form,
  FieldArray,
  FormikErrors,
  useField,
  useFormikContext
} from "formik";
import {
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormHelperText,
  Checkbox,
  FormControlLabel
} from "@mui/material";

interface DynamicField {
  name: string;
  phoneNo: string;
  address: string;
}

interface FormValues {
  accountHolderName: string;
  accountType: string;
  hasNominee: boolean;
  nominees: DynamicField[];
}

const optionArray = [
  { value: "Savings", label: "Savings" },
  { value: "Current", label: "Current" },
  { value: "Fixed Deposit", label: "Fixed Deposit" }
];

export function Test() {
  const initialValues: FormValues = {
    accountHolderName: "",
    accountType: "",
    hasNominee: false,
    nominees: []
  };

  return (
    <Formik<FormValues>
      initialValues={initialValues}
      validate={(values) => {
        const errors: FormikErrors<FormValues> = {};

        // Account Holder Name
        if (!values.accountHolderName) {
          errors.accountHolderName = "Account Holder Name is required";
        } else if (!/^[A-Z][a-zA-Z\s]*$/.test(values.accountHolderName)) {
          errors.accountHolderName = "Invalid Account Holder Name";
        }

        // Account Type
        if (!values.accountType) {
          errors.accountType = "Account Type is required";
        }

        // Cross-field rule: Fixed Deposit requires nominee
        if (values.accountType === "Fixed Deposit") {
          values.hasNominee = true;
        }

        // Nominee validation only if enabled
        if (values.hasNominee) {
          if (values.nominees.length === 0) {
            errors.nominees = "At least one nominee required" as any;
          } else {
            const nomineeErrors: any[] = [];

            values.nominees.forEach((nominee, index) => {
              const singleError: any = {};

              if (!nominee.name) singleError.name = "Name required";
              if (!nominee.phoneNo)
                singleError.phoneNo = "Phone No required";
              if (!nominee.address)
                singleError.address = "Address required";

              if (Object.keys(singleError).length > 0) {
                nomineeErrors[index] = singleError;
              }
            });

            if (nomineeErrors.length > 0) {
              errors.nominees = nomineeErrors;
            }
          }
        }

        return errors;
      }}
      onSubmit={(values, { setSubmitting }) => {
        console.log("Submitted Values:", values);
        setSubmitting(false);
      }}
    >
      {({ values, isSubmitting, isValid, setFieldValue }) => {
        return (
          <>
            <NomineeSideEffects />
            <Form>
              <FormikTextField
                name="accountHolderName"
                label="Account Holder Name"
              />

              <FormikSelectField
                name="accountType"
                label="Account Type"
              >
                {optionArray.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </FormikSelectField>

              <FormikCheckbox
                name="hasNominee"
                label="Add Nominee?"
                disabled={values.accountType === "Fixed Deposit"}
              />

              {values.hasNominee && (
                <FieldArray name="nominees">
                  {({ push, remove }) => (
                    <>
                      <Button
                        type="button"
                        onClick={() =>
                          push({ name: "", phoneNo: "", address: "" })
                        }
                      >
                        Add Nominee
                      </Button>

                      {values.nominees.map((_, index) => (
                        <div key={index} style={{ marginTop: 20 }}>
                          <FormikTextField
                            name={`nominees[${index}].name`}
                            label="Name"
                          />
                          <FormikTextField
                            name={`nominees[${index}].phoneNo`}
                            label="Phone No"
                          />
                          <FormikTextField
                            name={`nominees[${index}].address`}
                            label="Address"
                          />

                          <Button
                            type="button"
                            onClick={() => remove(index)}
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                    </>
                  )}
                </FieldArray>
              )}

              <Button
                type="submit"
                disabled={isSubmitting || !isValid}
              >
                Submit
              </Button>
            </Form>
          </>
        );
      }}
    </Formik>
  );
}

//
// 🔥 Side Effect Component (clean separation)
//
function NomineeSideEffects() {
  const { values, setFieldValue } =
    useFormikContext<FormValues>();

  useEffect(() => {
    if (!values.hasNominee && values.nominees.length > 0) {
      setFieldValue("nominees", []);
    }
  }, [values.hasNominee]);

  useEffect(() => {
    if (
      values.accountType === "Fixed Deposit" &&
      !values.hasNominee
    ) {
      setFieldValue("hasNominee", true);
    }
  }, [values.accountType]);

  return null;
}

//
// 🔥 Reusable Formik + MUI Inputs
//

function FormikTextField({
  name,
  ...props
}: {
  name: string;
  label: string;
}) {
  const [field, meta] = useField(name);

  return (
    <TextField
      {...field}
      {...props}
      fullWidth
      margin="normal"
      error={Boolean(meta.touched && meta.error)}
      helperText={meta.touched && meta.error}
    />
  );
}

function FormikSelectField({
  name,
  label,
  children
}: {
  name: string;
  label: string;
  children: React.ReactNode;
}) {
  const [field, meta] = useField(name);

  return (
    <FormControl
      fullWidth
      margin="normal"
      error={Boolean(meta.touched && meta.error)}
    >
      <InputLabel>{label}</InputLabel>
      <Select {...field} label={label}>
        {children}
      </Select>
      <FormHelperText>
        {meta.touched && meta.error}
      </FormHelperText>
    </FormControl>
  );
}

function FormikCheckbox({
  name,
  label,
  disabled
}: {
  name: string;
  label: string;
  disabled?: boolean;
}) {
  const [field] = useField({ name, type: "checkbox" });

  return (
    <FormControlLabel
      control={<Checkbox {...field} checked={field.value} />}
      label={label}
      disabled={disabled}
    />
  );
}