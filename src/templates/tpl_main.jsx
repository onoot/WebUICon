import React, { useContext, useEffect, useState } from 'react';
import PageHeader from '../components/nav/PageHeader'
import { StorageContext } from '../contex';

const Tpl_main = (props) => {
    const { user, setUser } = useContext(StorageContext);

    const { page } = props;

    return (
        <>
            <main
                style={{ padding: 10 + 'px' }}
                className="position-relative h-100 border-radius-lg ">
                <div className="container-fluid px-2 px-md-4 min-height-100 mt-4">
                    <div
                        className="page-header min-height-100 border-radius-xl mt-4"
                        style={{
                            backgroundImage:
                                'url("https://images.unsplash.com/photo-1531512073830-ba890ca4eba2?ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&ixlib=rb-1.2.1&auto=format&fit=crop&w=1920&q=80")',
                        }}
                    >
                        <span className="mask bg-gradient-dark opacity-6" />
                    </div>

                    <div className={`card card-body mx-2 mx-md-2 mt-n6`}>
                        <div className="row gx-4 mb-2">
                            <div className="col-auto my-auto">
                                <PageHeader />
                            </div>
                {page}

                        </div>

                    </div>
                </div>
            </main>
        </>

    );
};

export default Tpl_main;