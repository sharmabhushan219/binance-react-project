import React from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Table, TableBody, TableCell, TableRow } from "@mui/material";
import { TextField } from 'formik-mui';

import { Field, Form, Formik } from "formik";

import * as Yup from "yup";

interface EditUserDialogProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  selectedRow: {
    name: string;
    email: string;
    role: string;
  } | null;
}

export const EditUserDialog: React.FC<EditUserDialogProps> = ({ open, setOpen, selectedRow }) => {
    console.log('Selected Row in Dialog:', selectedRow);
  return (      
<Dialog open={open} onClose={() => setOpen(false)} fullWidth>
  <DialogTitle>Edit User</DialogTitle>

  <Formik
    enableReinitialize
    initialValues={{
      name: selectedRow?.name || '',
      email: selectedRow?.email || '',
      role: selectedRow?.role || '',
    }}
    validationSchema={Yup.object({
      name: Yup.string().required('Name required'),
      email: Yup.string().email().required('Email required'),
      role: Yup.string().required('Role required'),
    })}
    onSubmit={(values) => {
      console.log('Updated values:', values);
      setOpen(false);
    }}
  >
    {({ handleSubmit }) => (
      <Form onSubmit={handleSubmit}>
        <DialogContent dividers>
          <Field
            component={TextField}
            name="name"
            label="Name"
            fullWidth
            margin="normal"
          />

          <Field
            component={TextField}
            name="email"
            label="Email"
            fullWidth
            margin="normal"
          />

          <Field
            component={TextField}
            name="role"
            label="Role"
            fullWidth
            margin="normal"
          />
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button type="submit" variant="contained">
            Save
          </Button>
        </DialogActions>
      </Form>
    )}
  </Formik>
</Dialog>
);
};

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}



const rows: User[] = [
  { id: 1, name: 'John', email: 'john@test.com', role: 'Admin' },
  { id: 2, name: 'Jane', email: 'jane@test.com', role: 'User' },
];


export default function FormikPlayground() {
    const [open, setOpen] = React.useState(false);
    const [selectedRow, setSelectedRow] = React.useState<User | null>(null);
    const handleEdit = (row: User) => {
        console.log(row);
        setSelectedRow(row);
        setOpen(true);
    };
    

    return (
        <>
        <Table>
            <TableBody>
                {rows.map(row => (
                    <TableRow key={row.id}>
                        <TableCell>{row.name}</TableCell>
                        <TableCell>{row.email}</TableCell>
                        <TableCell>{row.role}</TableCell>
                        <TableCell>
                            <Button onClick={() => handleEdit(row)}>Edit</Button>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
        <EditUserDialog open={open} setOpen={setOpen} selectedRow={selectedRow} />
        </>
    );


}