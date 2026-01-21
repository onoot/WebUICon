import React, { useState } from 'react';

const Tpl_login = (props) => {
    const { page } = props;

    return (
        <>
            <main
                style={{ padding: 10 + 'px',  overflowY: 'hidden' }}
                className="position-relative h-100 border-radius-lg">

                {page}

            </main>
        </>
    );
};

export default Tpl_login;