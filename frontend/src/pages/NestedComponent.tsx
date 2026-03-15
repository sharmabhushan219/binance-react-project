import { ErrorMessage, Field, useFormikContext } from "formik";
import { InputLabel, Typography } from "@mui/material";
export default NestedComponent;

function NestedComponent(props: { companyFields: Array<any> }) {

    interface companyErrors {
        company?: {
            name?: string;
            address?: {
                street?: string;
                city?: string;
                zip?: string;
            };
        };
    }
    const { validateForm, touched, errors, values, setTouched, resetForm } = useFormikContext();
    const saveAddress = async () => {
        const errors:companyErrors = await validateForm();
        setTouched({
            company: {
                name: true,
                address: {
                    street: true,
                    city: true,
                    zip: true
                }
            }
        });
        console.log(await validateForm(), "validateForm");
        console.log(values)
        console.log('Validation errors:', errors);
        // 🔑 manually mark address fields as touched
        if (!errors.company?.address) {
            console.log('ADDRESS SAVED');
            resetForm();    
        }
    }
    return (
        <>
            <Typography variant="subtitle1">Company Information</Typography>
            {props.companyFields.map(field => (
                <div key={field.id}>
                    <InputLabel>{field.label}</InputLabel>
                    <Field label={field.label} name={field.name} />
                    <ErrorMessage className="error" name={field.name} />
                </div>
            ))}
            <button type="button" onClick={() => saveAddress()}>Save</button>
            <pre>{JSON.stringify({ errors, touched }, null, 2)}</pre>
        </>
    );
}